import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { isEmailConfigured, sendOtpEmail } from '../../server/mailer.js';

const TMP_STORE_PATH = path.join('/tmp', 'ai-calculator-y-store.json');
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const OTP_RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const OTP_MAX_REQUESTS = 5;
const OTP_MAX_ATTEMPTS = 5;
const LOGIN_RATE_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;
const ONLINE_WINDOW_MS = 60 * 1000;

export const PERMANENT_MASTER_ADMIN_EMAIL = (
  process.env.MASTER_ADMIN_EMAIL || 'yeaminh2003@gmail.com'
)
  .trim()
  .toLowerCase();

export const SUBSCRIPTIONS_ENABLED = process.env.SUBSCRIPTIONS_ENABLED === 'true';
export const UPI_ID = process.env.UPI_ID || '9593842775@ybl';
export const UPI_PAYEE_NAME = process.env.UPI_PAYEE_NAME || 'AI Calculator Y';

const DEFAULT_PLANS = [
  {
    id: 'free',
    name: 'Free Plan',
    priceInr: 0,
    historyLimit: 6,
    durationDays: null,
    paidEnabled: true,
    features: [
      'Maximum history: 6 calculations',
      'Full calculator access (14 categories)',
      'AI Calculator Y AI Assistant access',
      'Save favourite calculations',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Plan',
    priceInr: 9,
    historyLimit: 20,
    durationDays: null,
    paidEnabled: false,
    features: ['Temporarily paused'],
  },
  {
    id: 'pro_plus',
    name: 'Pro Plus Plan',
    priceInr: 15,
    historyLimit: 40,
    durationDays: null,
    paidEnabled: false,
    features: ['Temporarily paused'],
  },
];

// In-memory presence cache for live online visitors inside warm Vercel instance
const globalPresence = globalThis.__aiCalcYPresence || new Map();
globalThis.__aiCalcYPresence = globalPresence;

export function applyCors(req, res, methods = 'GET, POST, PATCH, OPTIONS') {
  const origin = req.headers.origin;
  const allowed = new Set([
    'https://ai-calculator-y.vercel.app',
    'https://aicalculatory.vercel.app',
    'http://localhost:5173',
    'http://localhost:5174',
  ]);
  if (origin && allowed.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
}

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  // Stable deterministic secret derived from server-side env vars so tokens remain valid across instances
  const seed = `${process.env.MASTER_ADMIN_PASSWORD || ''}:${process.env.GEMINI_API_KEY || ''}:ai_calc_y_v1`;
  return crypto.createHash('sha256').update(seed).digest('hex');
}

function timingSafeEqualStr(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

function createEmptyDb() {
  return {
    users: [],
    plans: DEFAULT_PLANS,
    history: {},
    otps: {},
    loginAttempts: {},
    auditLogs: [],
    totalVisits: 0,
    lifetimeViews: 0,
    seenVisitors: [],
  };
}

export function loadDb() {
  try {
    if (!fs.existsSync(TMP_STORE_PATH)) {
      const initial = createEmptyDb();
      ensureMasterAdminRecord(initial);
      return initial;
    }
    const raw = JSON.parse(fs.readFileSync(TMP_STORE_PATH, 'utf8'));
    const db = {
      users: Array.isArray(raw.users) ? raw.users : [],
      plans: Array.isArray(raw.plans) && raw.plans.length === 3 ? raw.plans : DEFAULT_PLANS,
      history: raw.history && typeof raw.history === 'object' ? raw.history : {},
      otps: raw.otps && typeof raw.otps === 'object' ? raw.otps : {},
      loginAttempts: raw.loginAttempts && typeof raw.loginAttempts === 'object' ? raw.loginAttempts : {},
      auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : [],
      totalVisits: typeof raw.totalVisits === 'number' ? raw.totalVisits : 0,
      lifetimeViews: typeof raw.lifetimeViews === 'number' ? raw.lifetimeViews : 0,
      seenVisitors: Array.isArray(raw.seenVisitors) ? raw.seenVisitors : [],
    };
    ensureMasterAdminRecord(db);
    return db;
  } catch {
    const initial = createEmptyDb();
    ensureMasterAdminRecord(initial);
    return initial;
  }
}

export function saveDb(db) {
  try {
    const tmp = `${TMP_STORE_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db), 'utf8');
    fs.renameSync(tmp, TMP_STORE_PATH);
  } catch {
    // non-fatal on constrained filesystems
  }
}

export function ensureMasterAdminRecord(db) {
  const existing = db.users.find((u) => u.email === PERMANENT_MASTER_ADMIN_EMAIL);
  if (existing) {
    existing.role = 'MASTER_ADMIN';
    existing.emailVerified = true;
    existing.suspended = false;
    return existing;
  }
  const masterRecord = {
    id: 'usr_master_admin_permanent',
    name: 'Master Admin',
    email: PERMANENT_MASTER_ADMIN_EMAIL,
    passwordHash: '', // Env-verified on login; never hardcoded
    role: 'MASTER_ADMIN',
    emailVerified: true,
    tokenVersion: 0,
    plan: 'free',
    planExpiresAt: null,
    suspended: false,
    lastLoginAt: null,
    createdAt: Date.now(),
  };
  db.users.push(masterRecord);
  return masterRecord;
}

export function verifyMasterAdminEnvPassword(candidatePassword) {
  const configured = (process.env.MASTER_ADMIN_PASSWORD || '').trim();
  if (!configured) {
    return { ok: false, notConfigured: true };
  }
  return { ok: timingSafeEqualStr(candidatePassword, configured), notConfigured: false };
}

export function hashPassword(password) {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (storedHash.startsWith('$2')) {
    return bcrypt.compareSync(password, storedHash);
  }
  return false;
}

export function createSessionToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tv: user.tokenVersion || 0,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  if (!timingSafeEqualStr(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

export function isAdminRole(role) {
  return role === 'admin' || role === 'MASTER_ADMIN';
}

export function getEffectivePlan(user) {
  if (!SUBSCRIPTIONS_ENABLED) return 'free';
  if (user.suspended) return 'free';
  if (user.plan !== 'free' && user.planExpiresAt && user.planExpiresAt < Date.now()) return 'free';
  return user.plan || 'free';
}

export function sanitizeUser(user, plans = DEFAULT_PLANS) {
  const effectivePlan = getEffectivePlan(user);
  const planObj = plans.find((p) => p.id === effectivePlan) || plans[0];
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.email === PERMANENT_MASTER_ADMIN_EMAIL ? 'MASTER_ADMIN' : user.role,
    emailVerified: Boolean(user.emailVerified),
    plan: effectivePlan,
    planName: planObj.name,
    historyLimit: planObj.historyLimit,
    planExpiresAt: user.planExpiresAt || null,
    suspended: Boolean(user.suspended),
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
  };
}

export function resolveAuthUser(req) {
  const token = extractToken(req);
  const decoded = verifySessionToken(token);
  if (!decoded) return { error: 'Authentication required. Please log in.', status: 401 };

  const db = loadDb();
  let user = db.users.find((u) => u.id === decoded.sub || u.email === decoded.email);

  // Always allow valid signed MASTER_ADMIN session across cold starts
  if (!user && decoded.email === PERMANENT_MASTER_ADMIN_EMAIL) {
    user = ensureMasterAdminRecord(db);
  }
  if (!user) return { error: 'Account not found.', status: 401 };
  if (user.email === PERMANENT_MASTER_ADMIN_EMAIL) {
    user.role = 'MASTER_ADMIN';
    user.emailVerified = true;
  }
  if ((user.tokenVersion || 0) !== (decoded.tv || 0)) {
    return { error: 'Session expired due to password reset. Please log in again.', status: 401 };
  }
  if (user.suspended && user.role !== 'MASTER_ADMIN') {
    return { error: 'Your account has been suspended by an administrator.', status: 403 };
  }
  return { user, db };
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

export async function issueOtp(db, email, purpose) {
  if (!isEmailConfigured()) {
    const err = new Error(
      'Email OTP delivery is not configured in Vercel Environment Variables yet. Add RESEND_API_KEY + verified RESEND_FROM_EMAIL (or SMTP_USER + SMTP_PASS) in Vercel and redeploy.',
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

export function validateAndConsumeOtp(db, email, purpose, otp) {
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
  if (!timingSafeEqualStr(hashOtp(otp), record.hash)) {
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

export function appendAuditLog(db, actor, action, target, details) {
  db.auditLogs.unshift({
    id: `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    actorId: actor.id,
    actorEmail: actor.email,
    action,
    target,
    details,
    timestamp: Date.now(),
  });
  db.auditLogs = db.auditLogs.slice(0, 300);
}

export function recordPresence({ visitorId, page, userLabel, isVisit }) {
  const now = Date.now();
  globalPresence.set(visitorId, {
    id: visitorId,
    userLabel: userLabel || 'Guest Visitor',
    page: page || 'home',
    lastSeen: now,
  });
  const cutoff = now - ONLINE_WINDOW_MS;
  for (const [id, info] of globalPresence.entries()) {
    if (info.lastSeen < cutoff) globalPresence.delete(id);
  }
  const db = loadDb();
  let dirty = false;
  if (isVisit === true) {
    db.lifetimeViews = (db.lifetimeViews || 0) + 1;
    dirty = true;
  }
  if (!db.seenVisitors.includes(visitorId)) {
    db.seenVisitors = [visitorId, ...db.seenVisitors].slice(0, 2000);
    db.totalVisits = (db.totalVisits || 0) + 1;
    dirty = true;
  }
  if (dirty) saveDb(db);
}

export function getOnlineVisitors() {
  const cutoff = Date.now() - ONLINE_WINDOW_MS;
  for (const [id, info] of globalPresence.entries()) {
    if (info.lastSeen < cutoff) globalPresence.delete(id);
  }
  return Array.from(globalPresence.values()).sort((a, b) => b.lastSeen - a.lastSeen);
}

export const LOGIN_RATE_CONFIG = {
  windowMs: LOGIN_RATE_WINDOW_MS,
  maxFailures: LOGIN_MAX_FAILURES,
};
