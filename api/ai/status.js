export default function handler(req, res) {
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
