import {
  applyCors,
  getEffectivePlan,
  resolveAuthUser,
} from './_lib/authStore.js';

export default function handler(req, res) {
  applyCors(req, res, 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const auth = resolveAuthUser(req);
  if (auth.error) return res.status(auth.status).json({ error: auth.error });

  const effectivePlan = getEffectivePlan(auth.user);
  const plan = auth.db.plans.find((p) => p.id === effectivePlan) || auth.db.plans[0];
  const items = auth.db.history[auth.user.id] || [];
  return res.status(200).json({ items, limit: plan.historyLimit, plan: effectivePlan });
}
