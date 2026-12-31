const ALLOWED_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'http://localhost:5173',
  'http://localhost:5174',
  'https://ai-calculator-y.vercel.app',
  'https://aicalculatory.vercel.app',
]);

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
}

export default function handler(req, res) {
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const configured = Boolean((process.env.GEMINI_API_KEY || '').trim());

  return res.status(200).json({
    configured,
    model,
    message: configured
      ? 'Gemini API is configured and ready.'
      : 'GEMINI_API_KEY is not configured in Vercel Environment Variables yet. Add it in Vercel Project Settings → Environment Variables and redeploy.',
  });
}
