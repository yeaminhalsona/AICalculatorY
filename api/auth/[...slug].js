import crypto from 'node:crypto';
import {
  applyCors,
  createSessionToken,
  ensureMasterAdminRecord,
  hashPassword,
  issueOtp,
  isValidEmail,
  loadDb,
  LOGIN_RATE_CONFIG,
  PERMANENT_MASTER_ADMIN_EMAIL,
  resolveAuthUser,
  sanitizeUser,
  saveDb,
  validateAndConsumeOtp,
  verifyMasterAdminEnvPassword,
  verifyPassword,
} from '../_lib/authStore.js';

function getSlugParts(req) {
  const raw = req.query?.slug;
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw) return raw.split('/').filter(Boolean);
  const urlPath = (req.url || '').split('?')[0].replace(/^\/api\/auth\/?/, '');
  return urlPath.split('/').filter(Boolean);
}

export default async function handler(req, res) {
  applyCors(req, res, 'GET, POST, PATCH, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const parts = getSlugParts(req);
  const action = parts[0] || '';
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  // ---- POST /api/auth/login ----
  if (action === 'login' && req.method === 'POST') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = loadDb();
    const now = Date.now();
    const fails = (db.loginAttempts[email] || []).filter(
      (ts) => now - ts < LOGIN_RATE_CONFIG.windowMs,
    );
    if (fails.length >= LOGIN_RATE_CONFIG.maxFailures) {
      return res.status(429).json({
        error: 'Too many failed login attempts. Please try again in 15 minutes.',
      });
    }

    // Permanent MASTER_ADMIN login verified strictly against server-side env var
    if (email === PERMANENT_MASTER_ADMIN_EMAIL) {
      const check = verifyMasterAdminEnvPassword(password);
      if (check.notConfigured) {
        return res.status(503).json({
          error:
            'MASTER_ADMIN_PASSWORD is not configured in Vercel Environment Variables yet. Add it under Project Settings → Environment Variables and redeploy.',
        });
      }
      if (!check.ok) {
        db.loginAttempts[email] = [...fails, now];
        saveDb(db);
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      const adminUser = ensureMasterAdminRecord(db);
      delete db.loginAttempts[email];
      adminUser.lastLoginAt = now;
      saveDb(db);
      const token = createSessionToken(adminUser);
      return res.status(200).json({ token, user: sanitizeUser(adminUser, db.plans) });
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
    return res.status(200).json({ token, user: sanitizeUser(user, db.plans) });
  }

  // ---- POST /api/auth/register ----
  if (action === 'register' && req.method === 'POST') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (email === PERMANENT_MASTER_ADMIN_EMAIL) {
      return res.status(409).json({
        error: 'This email is reserved for the Master Admin account. Please use Login instead.',
      });
    }

    const db = loadDb();
    if (db.users.some((u) => u.email === email)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    try {
      await issueOtp(db, email, 'verify');
    } catch (err) {
      return res.status(err.status || 502).json({ error: err.message });
    }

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
    db.users.push(user);
    saveDb(db);

    return res.status(201).json({
      requiresVerification: true,
      email,
      message: 'Account created! Enter the 6-digit verification OTP sent to your email.',
    });
  }

  // ---- POST /api/auth/verify-email-otp ----
  if (action === 'verify-email-otp' && req.method === 'POST') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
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
    return res.status(200).json({ token, user: sanitizeUser(user, db.plans) });
  }

  // ---- POST /api/auth/resend-otp ----
  if (action === 'resend-otp' && req.method === 'POST') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const purpose = body.purpose === 'reset' ? 'reset' : 'verify';
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) return res.status(200).json({ message: 'If that account exists, a new OTP has been sent.' });
    try {
      await issueOtp(db, email, purpose);
    } catch (err) {
      return res.status(err.status || 502).json({ error: err.message });
    }
    return res.status(200).json({ message: 'A new 6-digit OTP has been sent to your email.' });
  }

  // ---- POST /api/auth/forgot-password ----
  if (action === 'forgot-password' && req.method === 'POST') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (email === PERMANENT_MASTER_ADMIN_EMAIL) {
      return res.status(400).json({
        error: 'The Master Admin password is managed securely via server environment variables.',
      });
    }
    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) return res.status(200).json({ message: 'If that email is registered, a 6-digit OTP has been sent.' });
    try {
      await issueOtp(db, email, 'reset');
    } catch (err) {
      return res.status(err.status || 502).json({ error: err.message });
    }
    return res.status(200).json({ message: 'A 6-digit password reset OTP has been sent to your email.' });
  }

  // ---- POST /api/auth/reset-password ----
  if (action === 'reset-password' && req.method === 'POST') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'Enter your email and the 6-digit reset OTP.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    if (email === PERMANENT_MASTER_ADMIN_EMAIL) {
      return res.status(403).json({
        error: 'The Master Admin password is managed securely via server environment variables.',
      });
    }
    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    const check = validateAndConsumeOtp(db, email, 'reset', otp);
    if (!check.ok) return res.status(check.status).json({ error: check.error });
    user.passwordHash = hashPassword(newPassword);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.emailVerified = true;
    saveDb(db);
    return res.status(200).json({ ok: true, message: 'Password reset successfully. Please log in.' });
  }

  // ---- GET /api/auth/me ----
  if (action === 'me' && req.method === 'GET') {
    const auth = resolveAuthUser(req);
    if (auth.error) return res.status(auth.status).json({ error: auth.error });
    return res.status(200).json({ user: sanitizeUser(auth.user, auth.db.plans) });
  }

  // ---- PATCH /api/auth/profile ----
  if (action === 'profile' && req.method === 'PATCH') {
    const auth = resolveAuthUser(req);
    if (auth.error) return res.status(auth.status).json({ error: auth.error });
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 1 || name.length > 80) {
      return res.status(400).json({ error: 'Name must be between 1 and 80 characters.' });
    }
    auth.user.name = name;
    saveDb(auth.db);
    return res.status(200).json({ user: sanitizeUser(auth.user, auth.db.plans) });
  }

  // ---- POST /api/auth/logout ----
  if (action === 'logout' && req.method === 'POST') {
    return res.status(200).json({ ok: true });
  }

  return res.status(404).json({ error: 'Auth endpoint not found.' });
}
