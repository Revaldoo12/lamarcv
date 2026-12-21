/**
 * Production Serverless API Template (Vercel Functions / Node 20+)
 * Endpoint: POST /api/polish
 *
 * Security controls included:
 * 1. Keeps GEMINI_API_KEY strictly on the server (never exposed in browser bundle).
 * 2. Enforces strict CORS / Origin allowlist.
 * 3. Validates input length & language enum.
 * 4. Simple in-memory IP rate limit (replace with Upstash Redis in multi-instance prod).
 */
const RATE_WINDOW_MS = 60_000;
const MAX_REQ_PER_WINDOW = 15;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQ_PER_WINDOW;
}

export default async function handler(req: {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: { text?: unknown; language?: unknown };
}, res: {
  status: (code: number) => { json: (body: unknown) => void };
  setHeader: (name: string, value: string) => void;
}) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  const origin = String(req.headers.origin || '');
  if (allowedOrigin && origin && origin !== allowedOrigin) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi dalam 1 menit.' });
  }

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const language = req.body?.language === 'id' ? 'id' : 'en';

  if (!text || text.length > 600) {
    return res.status(400).json({ error: 'Teks wajib diisi (maksimal 600 karakter).' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'Layanan AI server belum dikonfigurasi.' });
  }

  const langLabel = language === 'en' ? 'professional English' : 'Bahasa Indonesia profesional';
  const prompt = `Rewrite this resume bullet point into ONE concise, ATS-friendly bullet point in ${langLabel}. Start with a strong action verb, keep facts strictly accurate without inventing numbers, and return ONLY the rewritten sentence:\n\n"${text}"`;

  const upstream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    }
  );

  if (!upstream.ok) {
    return res.status(502).json({ error: 'Gagal menghubungi layanan AI.' });
  }

  const data = (await upstream.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rewritten = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

  return res.status(200).json({ text: rewritten.replace(/^[-•*]\s*/, '').replace(/^"|"$/g, '') });
}
