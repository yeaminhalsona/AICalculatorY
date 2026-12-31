import {
  appendAuditLog,
  applyCors,
  getOnlineVisitors,
  isAdminRole,
  resolveAuthUser,
  sanitizeUser,
  saveDb,
} from '../_lib/authStore.js';

function getSlugParts(req) {
  const raw = req.query?.slug;
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw) return raw.split('/').filter(Boolean);
  const urlPath = (req.url || '').split('?')[0].replace(/^\/api\/admin\/?/, '');
  return urlPath.split('/').filter(Boolean);
}

export default function handler(req, res) {
  applyCors(req, res, 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const auth = resolveAuthUser(req);
  if (auth.error) return res.status(auth.status).json({ error: auth.error });
  if (!isAdminRole(auth.user.role)) {
    return res.status(403).json({ error: 'Administrator access required.' });
  }

  const parts = getSlugParts(req);
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const db = auth.db;

  // ---- GET /api/admin/overview ----
  if (parts[0] === 'overview' && req.method === 'GET') {
    const users = db.users.map((u) => sanitizeUser(u, db.plans));
    const onlineVisitors = getOnlineVisitors();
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
    return res.status(200).json({
      stats,
      users,
      onlineVisitors,
      auditLogs: db.auditLogs.slice(0, 80),
    });
  }

  // ---- POST /api/admin/users/:id/status ----
  if (parts[0] === 'users' && parts[1] && parts[2] === 'status' && req.method === 'POST') {
    const user = db.users.find((u) => u.id === parts[1]);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.role === 'MASTER_ADMIN') {
      return res.status(403).json({ error: 'Cannot suspend the Master Admin account.' });
    }
    if (typeof body.suspended === 'boolean') {
      user.suspended = body.suspended;
      appendAuditLog(
        db,
        auth.user,
        user.suspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
        user.email,
        `suspended=${user.suspended}`,
      );
      saveDb(db);
    }
    return res.status(200).json({ user: sanitizeUser(user, db.plans) });
  }

  // ---- POST /api/admin/users/:id/role ----
  if (parts[0] === 'users' && parts[1] && parts[2] === 'role' && req.method === 'POST') {
    if (auth.user.role !== 'MASTER_ADMIN') {
      return res.status(403).json({ error: 'Only the Master Admin can assign or remove admin roles.' });
    }
    const user = db.users.find((u) => u.id === parts[1]);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.role === 'MASTER_ADMIN') {
      return res.status(403).json({ error: 'Master Admin role cannot be changed.' });
    }
    const newRole = body.role === 'admin' ? 'admin' : 'user';
    user.role = newRole;
    appendAuditLog(db, auth.user, 'ROLE_UPDATED', user.email, `role=${newRole}`);
    saveDb(db);
    return res.status(200).json({ user: sanitizeUser(user, db.plans) });
  }

  return res.status(404).json({ error: 'Admin endpoint not found.' });
}
