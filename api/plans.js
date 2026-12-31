import {
  applyCors,
  loadDb,
  SUBSCRIPTIONS_ENABLED,
  UPI_ID,
  UPI_PAYEE_NAME,
} from './_lib/authStore.js';
import { isEmailConfigured } from '../server/mailer.js';

export default function handler(req, res) {
  applyCors(req, res, 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const db = loadDb();
  return res.status(200).json({
    plans: db.plans,
    subscriptionsEnabled: SUBSCRIPTIONS_ENABLED,
    upi: { id: UPI_ID, payeeName: UPI_PAYEE_NAME },
    emailOtpConfigured: isEmailConfigured(),
  });
}
