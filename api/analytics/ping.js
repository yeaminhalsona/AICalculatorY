import { applyCors, recordPresence } from './_lib/authStore.js';

export default function handler(req, res) {
  applyCors(req, res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const visitorId =
    typeof body.visitorId === 'string' ? body.visitorId.trim().slice(0, 64) : '';
  if (!visitorId) return res.status(400).json({ error: 'visitorId required' });

  recordPresence({
    visitorId,
    page: typeof body.page === 'string' ? body.page.trim().slice(0, 60) : 'home',
    userLabel:
      typeof body.userLabel === 'string' ? body.userLabel.trim().slice(0, 80) : 'Guest Visitor',
    isVisit: body.isVisit === true,
  });

  return res.status(200).json({ ok: true });
}
