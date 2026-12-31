import { GoogleGenAI } from '@google/genai';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const MAX_MESSAGES = 40;
const MAX_MESSAGE_CHARS = 8000;

const SYSTEM_INSTRUCTION = `You are AI Calculator Y AI, a brilliant, friendly, and accurate assistant inside the AI Calculator Y ("All Calculations in One Place") platform.

Your core strengths:
1. General helpful AI chat.
2. Mathematics problem solving (algebra, calculus, matrices, probability, statistics, number theory).
3. Clear step-by-step mathematical explanations showing every intermediate step.
4. Scientific formula explanations (physics, chemistry, engineering, units, derivations).
5. Financial & business calculation explanations (EMI, SIP, compounding, GST/tax, ROI, inflation).
6. Study assistance and intuitive concept breakdowns.

Formatting rules:
- Use clean Markdown with headings, bullet points, and bold key results when helpful.
- Format inline mathematical expressions with single dollar signs like $x^2 + 2x + 1 = 0$ and block equations with double dollar signs on their own lines like:
$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$
- Double-check arithmetic and signs carefully before answering.
- For health or financial topics, keep explanations educational and remind users to consult qualified professionals when making important decisions.`;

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
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
}

export default async function handler(req, res) {
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(503).json({
      error:
        'GEMINI_API_KEY is not configured in Vercel Environment Variables. Add it under Project Settings → Environment Variables and redeploy.',
      code: 'MISSING_API_KEY',
    });
  }

  const rawMessages = req.body?.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return res.status(400).json({
      error: 'Request must include a non-empty messages array.',
      code: 'INVALID_PAYLOAD',
    });
  }

  const sanitized = rawMessages
    .slice(-MAX_MESSAGES)
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'model') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0,
    )
    .map((m) => ({
      role: m.role,
      text: m.text.trim().slice(0, MAX_MESSAGE_CHARS),
    }));

  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
    return res.status(400).json({
      error: 'The latest message must be a non-empty user prompt.',
      code: 'INVALID_LAST_MESSAGE',
    });
  }

  const latestPrompt = sanitized[sanitized.length - 1].text;
  const history = sanitized.slice(0, -1).map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const preferredLanguage =
    req.body?.language === 'Bengali' || req.body?.language === 'Hindi'
      ? req.body.language
      : 'English';

  let dynamicInstruction = `${SYSTEM_INSTRUCTION}\n\nPreferred response language: ${preferredLanguage}. Always write your explanations clearly in ${preferredLanguage} (keep standard math symbols/formulas readable).`;

  const ctx = req.body?.screenContext;
  if (ctx && typeof ctx === 'object') {
    const safePage = typeof ctx.pageName === 'string' ? ctx.pageName.slice(0, 80) : '';
    const safeHeading = typeof ctx.activeHeading === 'string' ? ctx.activeHeading.slice(0, 160) : '';
    const safeTab = typeof ctx.activeSubTab === 'string' ? ctx.activeSubTab.slice(0, 60) : '';
    const safeFields = Array.isArray(ctx.visibleFields)
      ? ctx.visibleFields
          .filter((f) => typeof f === 'string')
          .slice(0, 12)
          .map((f) => f.slice(0, 140))
      : [];
    const safeSummary =
      typeof ctx.visibleSummary === 'string' ? ctx.visibleSummary.slice(0, 1400) : '';

    if (safePage || safeSummary) {
      dynamicInstruction += `\n\nActive AI Calculator Y Screen Context (application-level only, no screenshots):
- Page: ${safePage}${safeTab ? ` (${safeTab})` : ''}
- Active heading: ${safeHeading}
${safeFields.length > 0 ? `- Visible fields & current values:\n  - ${safeFields.join('\n  - ')}` : ''}
- Visible page excerpt: ${safeSummary}

Use this context accurately to explain the active calculator, formulas, inputs, and visible results in simple language. Never invent numbers that are not present.`;
    }
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const chat = ai.chats.create({
      model: MODEL,
      history,
      config: {
        systemInstruction: dynamicInstruction,
      },
    });

    const response = await chat.sendMessage({ message: latestPrompt });
    const reply = response.text?.trim();

    if (!reply) {
      return res.status(502).json({
        error: 'Gemini returned an empty response. Please try rephrasing your question.',
        code: 'EMPTY_RESPONSE',
      });
    }

    return res.status(200).json({ reply, model: MODEL });
  } catch (err) {
    console.error('[AI Calculator Y] Vercel Gemini API error:', err instanceof Error ? err.message : err);
    return res.status(502).json({
      error: 'Unable to get a response from Gemini API right now. Check GEMINI_API_KEY, quota, or try again shortly.',
      code: 'UPSTREAM_ERROR',
    });
  }
}
