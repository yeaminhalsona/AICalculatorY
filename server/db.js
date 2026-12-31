import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.resolve(__dirname, 'data');
export const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'store.json');

export const UPI_ID = process.env.UPI_ID || '9593842775@ybl';
export const UPI_PAYEE_NAME = process.env.UPI_PAYEE_NAME || 'AI Calculator Y';
export const SUBSCRIPTIONS_ENABLED = process.env.SUBSCRIPTIONS_ENABLED === 'true';

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  const secretPath = path.join(DATA_DIR, '.session_secret');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(secretPath)) {
    return fs.readFileSync(secretPath, 'utf8').trim();
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretPath, generated, { mode: 0o600 });
  return generated;
}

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

function createEmptyDb() {
  return {
    users: [],
    plans: DEFAULT_PLANS,
    payments: [],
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
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    const initial = createEmptyDb();
    saveDb(initial);
    return initial;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    return {
      users: Array.isArray(raw.users) ? raw.users : [],
      plans: Array.isArray(raw.plans) && raw.plans.length === 3 ? raw.plans : DEFAULT_PLANS,
      payments: Array.isArray(raw.payments) ? raw.payments : [],
      history: raw.history && typeof raw.history === 'object' ? raw.history : {},
      otps: raw.otps && typeof raw.otps === 'object' ? raw.otps : {},
      loginAttempts:
        raw.loginAttempts && typeof raw.loginAttempts === 'object' ? raw.loginAttempts : {},
      auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : [],
      totalVisits: typeof raw.totalVisits === 'number' ? raw.totalVisits : 0,
      lifetimeViews:
        typeof raw.lifetimeViews === 'number'
          ? raw.lifetimeViews
          : typeof raw.totalVisits === 'number'
            ? raw.totalVisits
            : 0,
      seenVisitors: Array.isArray(raw.seenVisitors) ? raw.seenVisitors : [],
    };
  } catch {
    return createEmptyDb();
  }
}

export function saveDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function hashPassword(password) {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  // Support bcrypt hashes cleanly
  if (storedHash.startsWith('$2')) {
    return bcrypt.compareSync(password, storedHash);
  }
  // Legacy fallback for any pre-existing scrypt salt:hash record
  if (storedHash.includes(':')) {
    const [salt, originalHex] = storedHash.split(':');
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    return derived.length === original.length && crypto.timingSafeEqual(derived, original);
  }
  return false;
}

export function createSessionToken(user) {
  const secret = getSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      role: user.role,
      tv: user.tokenVersion || 0, // Invalidates all prior tokens on password reset
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const secret = getSessionSecret();
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function getEffectivePlan(user) {
  // Subscriptions temporarily disabled: all users receive Free Plan access
  if (!SUBSCRIPTIONS_ENABLED) return 'free';
  if (user.suspended) return 'free';
  if (user.plan !== 'free' && user.planExpiresAt && user.planExpiresAt < Date.now()) {
    return 'free';
  }
  return user.plan || 'free';
}

export function isAdminRole(role) {
  return role === 'admin' || role === 'MASTER_ADMIN';
}

export function sanitizeUser(user, plans) {
  const effectivePlan = getEffectivePlan(user);
  const planObj = plans.find((p) => p.id === effectivePlan) || plans[0];
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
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

/**
 * Seeds the single initial MASTER_ADMIN account strictly from environment variables.
 * Never hardcodes credentials!
 */
export function ensureSeededAdmin() {
  const adminEmail = (process.env.MASTER_ADMIN_EMAIL || 'yeaminh2003@gmail.com')
    .trim()
    .toLowerCase();
  const adminPassword = (process.env.MASTER_ADMIN_PASSWORD || '').trim();
  if (!adminEmail || !adminPassword) {
    console.log(
      `[AI Calculator Y] MASTER_ADMIN_PASSWORD not set in .env — skipping initial MASTER_ADMIN seed for ${adminEmail}.`,
    );
    return;
  }
  const db = loadDb();
  const existing = db.users.find((u) => u.email === adminEmail);
  if (existing) {
    if (existing.role !== 'MASTER_ADMIN') {
      existing.role = 'MASTER_ADMIN';
      existing.emailVerified = true;
      saveDb(db);
    }
    return;
  }
  db.users.push({
    id: `usr_master_${crypto.randomBytes(4).toString('hex')}`,
    name: 'Master Admin',
    email: adminEmail,
    passwordHash: hashPassword(adminPassword),
    role: 'MASTER_ADMIN',
    emailVerified: true,
    tokenVersion: 0,
    plan: 'free',
    planExpiresAt: null,
    suspended: false,
    lastLoginAt: null,
    createdAt: Date.now(),
  });
  saveDb(db);
  console.log(`[AI Calculator Y] Seeded MASTER_ADMIN account for ${adminEmail}`);
}
