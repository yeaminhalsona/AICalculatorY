import crypto from 'node:crypto';
import {
  appendAuditLog,
  createSessionToken,
  ensureSeededAdmin,
  getEffectivePlan,
  hashPassword,
  isAdminRole,
  loadDb,
  sanitizeUser,
  saveDb,
  SUBSCRIPTIONS_ENABLED,
  UPI_ID,
  UPI_PAYEE_NAME,
  verifyPassword,
  verifySessionToken,
} from '../db.js';
import { isEmailConfigured, sendOtpEmail } from '../mailer.js';

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const OTP_RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const OTP_MAX_REQUESTS = 5;
const OTP_MAX_ATTEMPTS = 5;

const LOGIN_RATE_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;
const ONLINE_WINDOW_MS = 60 * 1000; // Active within last 60 seconds = Online Now

// Lightweight in-memory live presence map (visitorId -> presence info)
const activeVisitors = new Map();

function pruneOnlineVisitors() {
  const cutoff = Date.now() - ONLINE_WINDOW_MS;
  for (const [id, info] of activeVisitors.entries()) {
    if (info.lastSeen < cutoff) activeVisitors.delete(id);
  }
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  const decoded = verifySessionToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === decoded.sub);
  if (!user) {
    return res.status(401).json({ error: 'Account not found.' });
  }
  if ((user.tokenVersion || 0) !== (decoded.tv || 0)) {
    return res.status(401).json({ error: 'Session expired due to password reset. Please log in again.' });
  }
  if (user.suspended) {
    return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
  }
  req.authUser = user;
  req.db = db;
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.authUser || !isAdminRole(req.authUser.role)) {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  return next();
}

async function issueOtp(db, email, purpose) {
  if (!isEmailConfigured()) {
    const err = new Error(
      'Resend email OTP delivery is not configured yet on the server. Add RESEND_API_KEY and a verified RESEND_FROM_EMAIL to .env and restart the backend.',
    );
    err.status = 503;
    throw err;
  }

  const key = `${purpose}:${email}`;
  const now = Date.now();
  const existing = db.otps[key];

  if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
    const waitSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    const err = new Error(`Please wait ${waitSeconds}s before requesting another OTP.`);
    err.status = 429;
    throw err;
  }

  const recent = (existing?.requestTimestamps || []).filter((ts) => now - ts < OTP_RATE_WINDOW_MS);
  if (recent.length >= OTP_MAX_REQUESTS) {
    const err = new Error('Too many OTP requests. Please try again in 15 minutes.');
    err.status = 429;
    throw err;
  }

  const otpCode = String(crypto.randomInt(100000, 1000000));
  await sendOtpEmail(email, otpCode);

  db.otps[key] = {
    hash: hashOtp(otpCode),
    expiresAt: now + OTP_EXPIRY_MS,
    attempts: 0,
    lastSentAt: now,
    requestTimestamps: [...recent, now],
  };
  saveDb(db);
}

function validateAndConsumeOtp(db, email, purpose, otp) {
  const key = `${purpose}:${email}`;
  const record = db.otps[key];
  if (!record) return { ok: false, status: 400, error: 'No active OTP found. Please request a new code.' };
  if (Date.now() > record.expiresAt) {
    delete db.otps[key];
    saveDb(db);
    return { ok: false, status: 400, error: 'Your OTP has expired (5 min limit). Request a new code.' };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    delete db.otps[key];
    saveDb(db);
    return { ok: false, status: 429, error: 'Too many invalid attempts. Please request a new OTP.' };
  }
  const cand = Buffer.from(hashOtp(otp), 'hex');
  const exp = Buffer.from(record.hash, 'hex');
  const match = cand.length === exp.length && crypto.timingSafeEqual(cand, exp);
  if (!match) {
    record.attempts += 1;
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - record.attempts);
    if (remaining === 0) delete db.otps[key];
    saveDb(db);
    return {
      ok: false,
      status: 401,
      error:
        remaining > 0
          ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
          : 'Too many incorrect attempts. Please request a new OTP.',
    };
  }
  delete db.otps[key];
  return { ok: true };
}

export function registerAccountRoutes(app) {
  ensureSeededAdmin();

  app.get('/api/plans', (_req, res) => {
    const db = loadDb();
    res.json({
      plans: db.plans,
      subscriptionsEnabled: SUBSCRIPTIONS_ENABLED,
      upi: { id: UPI_ID, payeeName: UPI_PAYEE_NAME },
      emailOtpConfigured: isEmailConfigured(),
    });
  });

  // ---- Lightweight Live Visitor Presence & Total Visits ----
  app.post('/api/analytics/ping', (req, res) => {
    const visitorId =
      typeof req.body?.visitorId === 'string' ? req.body.visitorId.trim().slice(0, 64) : '';
    const page = typeof req.body?.page === 'string' ? req.body.page.trim().slice(0, 60) : 'home';
    const userLabel =
      typeof req.body?.userLabel === 'string' ? req.body.userLabel.trim().slice(0, 80) : 'Guest Visitor';

    if (!visitorId) return res.status(400).json({ error: 'visitorId required' });

    const now = Date.now();
    activeVisitors.set(visitorId, {
      id: visitorId,
      userLabel: userLabel || 'Guest Visitor',
      page,
      lastSeen: now,
    });
    pruneOnlineVisitors();

    const db = loadDb();
    let dirty = false;
    if (req.body?.isVisit === true) {
      db.lifetimeViews = (db.lifetimeViews || 0) + 1;
      dirty = true;
    }
    if (!db.seenVisitors.includes(visitorId)) {
      db.seenVisitors = [visitorId, ...db.seenVisitors].slice(0, 2000);
      db.totalVisits = (db.totalVisits || 0) + 1;
      dirty = true;
    }
    if (dirty) saveDb(db);

    res.json({ ok: true });
  });

  // ---- Register (Name + Email + Password + First-Login Email OTP) ----
  app.post('/api/auth/register', async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const db = loadDb();
    if (db.users.some((u) => u.email === email)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Create unverified user with role STRICTLY 'user' (never allow self-admin registration)
    const user = {
      id: `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      name: name.slice(0, 80),
      email,
      passwordHash: hashPassword(password),
      role: 'user',
      emailVerified: false,
      tokenVersion: 0,
      plan: 'free',
      planExpiresAt: null,
      suspended: false,
      lastLoginAt: null,
      createdAt: Date.now(),
    };

    try {
      await issueOtp(db, email, 'verify');
    } catch (err) {
      return res.status(err.status || 502).json({ error: err.message });
    }

    db.users.push(user);
    saveDb(db);

    return res.status(201).json({
      requiresVerification: true,
      email,
      message: 'Account created! Enter the 6-digit verification OTP sent to your email.',
    });
  });

  // ---- Verify Email OTP (First-Login Activation) ----
  app.post('/api/auth/verify-email-otp', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'Enter a valid email and 6-digit OTP.' });
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) return res.status(404).json({ error: 'Account not found.' });

    const check = validateAndConsumeOtp(db, email, 'verify', otp);
    if (!check.ok) return res.status(check.status).json({ error: check.error });

    user.emailVerified = true;
    user.lastLoginAt = Date.now();
    saveDb(db);

    const token = createSessionToken(user);
    return res.json({ token, user: sanitizeUser(user, db.plans) });
  });

  // ---- Resend OTP (Verify or Forgot Password) ----
  app.post('/api/auth/resend-otp', async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const purpose = req.body?.purpose === 'reset' ? 'reset' : 'verify';
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });

    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) {
      return res.json({ message: 'If that account exists, a new OTP has been sent.' });
    }

    try {
      await issueOtp(db, email, purpose);
    } catch (err) {
      return res.status(err.status || 502).json({ error: err.message });
    }
    return res.json({ message: 'A new 6-digit OTP has been sent to your email.' });
  });

  // ---- Normal Email + Password Login (No OTP required for verified users) ----
  app.post('/api/auth/login', async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = loadDb();
    const now = Date.now();
    const fails = (db.loginAttempts[email] || []).filter((ts) => now - ts < LOGIN_RATE_WINDOW_MS);
    if (fails.length >= LOGIN_MAX_FAILURES) {
      return res.status(429).json({
        error: 'Too many failed login attempts. Please try again in 15 minutes.',
      });
    }

    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      db.loginAttempts[email] = [...fails, now];
      saveDb(db);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.suspended) {
      return res.status(403).json({ error: 'Your account has been suspended. Contact the administrator.' });
    }

    if (!user.emailVerified) {
      try {
        await issueOtp(db, email, 'verify');
      } catch (err) {
        return res.status(err.status || 502).json({ error: err.message });
      }
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        error: 'Please verify your email first. A 6-digit OTP has been sent to your inbox.',
      });
    }

    delete db.loginAttempts[email];
    user.lastLoginAt = now;
    saveDb(db);

    const token = createSessionToken(user);
    return res.json({ token, user: sanitizeUser(user, db.plans) });
  });

  // ---- Forgot Password & OTP Reset (Invalidates all old sessions) ----
  app.post('/api/auth/forgot-password', async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });

    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) {
      return res.json({ message: 'If that email is registered, a 6-digit OTP has been sent.' });
    }

    try {
      await issueOtp(db, email, 'reset');
    } catch (err) {
      return res.status(err.status || 502).json({ error: err.message });
    }
    return res.json({ message: 'A 6-digit password reset OTP has been sent to your email.' });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'Enter your email and the 6-digit reset OTP.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) return res.status(404).json({ error: 'Account not found.' });

    const check = validateAndConsumeOtp(db, email, 'reset', otp);
    if (!check.ok) return res.status(check.status).json({ error: check.error });

    user.passwordHash = hashPassword(newPassword);
    user.tokenVersion = (user.tokenVersion || 0) + 1; // Invalidates ALL old sessions!
    user.emailVerified = true;
    saveDb(db);

    return res.json({ ok: true, message: 'Password reset successfully. Please log in with your new password.' });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: sanitizeUser(req.authUser, req.db.plans) });
  });

  app.patch('/api/auth/profile', requireAuth, (req, res) => {
    const db = req.db;
    const user = db.users.find((u) => u.id === req.authUser.id);
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 1 || name.length > 80) {
      return res.status(400).json({ error: 'Name must be between 1 and 80 characters.' });
    }
    user.name = name;
    saveDb(db);
    return res.json({ user: sanitizeUser(user, db.plans) });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // ---- Server-Enforced Calculation History (Free = 5 entries while subscriptions paused) ----
  app.get('/api/history', requireAuth, (req, res) => {
    const effectivePlan = getEffectivePlan(req.authUser);
    const plan = req.db.plans.find((p) => p.id === effectivePlan) || req.db.plans[0];
    const items = req.db.history[req.authUser.id] || [];
    res.json({ items, limit: plan.historyLimit, plan: effectivePlan });
  });

  // ---- Admin & MASTER_ADMIN APIs ----
  app.get('/api/admin/overview', requireAuth, requireAdmin, (req, res) => {
    pruneOnlineVisitors();
    const db = req.db;
    const users = db.users.map((u) => sanitizeUser(u, db.plans));
    const onlineVisitors = Array.from(activeVisitors.values()).sort(
      (a, b) => b.lastSeen - a.lastSeen,
    );
    const stats = {
      totalUsers: users.length,
      verifiedUsers: users.filter((u) => u.emailVerified).length,
      unverifiedUsers: users.filter((u) => !u.emailVerified).length,
      activeUsers: users.filter((u) => !u.suspended && u.emailVerified).length,
      suspendedUsers: users.filter((u) => u.suspended).length,
      onlineNow: onlineVisitors.length,
      totalVisits: db.totalVisits || 0,
      lifetimeViews: db.lifetimeViews || db.totalVisits || 0,
    };
    res.json({ stats, users, onlineVisitors, auditLogs: db.auditLogs.slice(0, 80) });
  });

  app.post('/api/admin/users/:id/status', requireAuth, requireAdmin, (req, res) => {
    const db = req.db;
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.role === 'MASTER_ADMIN') {
      return res.status(403).json({ error: 'Cannot suspend the Master Admin account.' });
    }
    if (typeof req.body?.suspended === 'boolean') {
      user.suspended = req.body.suspended;
      appendAuditLog(
        db,
        req.authUser,
        user.suspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
        user.email,
        `suspended=${user.suspended}`,
      );
      saveDb(db);
    }
    res.json({ user: sanitizeUser(user, db.plans) });
  });

  // ONLY MASTER_ADMIN can assign or remove administrative roles!
  app.post('/api/admin/users/:id/role', requireAuth, (req, res) => {
    if (req.authUser.role !== 'MASTER_ADMIN') {
      return res.status(403).json({ error: 'Only the Master Admin can assign or remove admin roles.' });
    }
    const db = req.db;
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.role === 'MASTER_ADMIN') {
      return res.status(403).json({ error: 'Master Admin role cannot be changed.' });
    }
    const newRole = req.body?.role === 'admin' ? 'admin' : 'user';
    user.role = newRole;
    appendAuditLog(db, req.authUser, 'ROLE_UPDATED', user.email, `role=${newRole}`);
    saveDb(db);
    res.json({ user: sanitizeUser(user, db.plans) });
  });
}
