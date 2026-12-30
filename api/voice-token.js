/**
 * GET /api/voice-token?mode=voice|text
 *
 * Swaps the secret ElevenLabs key for a short-lived credential for ONE agent.
 * The key never leaves the server. Needs two environment variables:
 *   ELEVENLABS_API_KEY   an sk_… key from the account that holds the cloned voice
 *   ELEVENLABS_AGENT_ID  printed by `node agent/setup.mjs`
 * Without them it answers 503 and the site falls back to its built-in text brain.
 *
 * The limits here are a first line only: they live in this server instance's
 * memory. The hard caps on cost are the agent's own daily, concurrency and
 * call-length limits, set by agent/setup.mjs.
 */
const API = 'https://api.elevenlabs.io/v1/convai/conversation';
const WINDOW_MS = 10 * 60 * 1000;
const PER_WINDOW = 12;
const seen = new Map();

function allowed(ip) {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (now - v.at > WINDOW_MS) seen.delete(k);
  const e = seen.get(ip);
  if (!e || now - e.at > WINDOW_MS) {
    seen.set(ip, { at: now, n: 1 });
    return true;
  }
  return ++e.n <= PER_WINDOW;
}

/** Only this site's own pages may ask. */
function sameSite(req) {
  const site = req.headers['sec-fetch-site'];
  if (site) return site === 'same-origin';
  const from = req.headers.origin || req.headers.referer;
  try {
    return !!from && new URL(from).host === (req.headers['x-forwarded-host'] || req.headers.host);
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  const send = (status, body) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(405, { error: 'Method not allowed' });
  }
  if (!sameSite(req)) return send(403, { error: 'Not allowed from here' });

  const key = process.env.ELEVENLABS_API_KEY;
  const agent = process.env.ELEVENLABS_AGENT_ID;
  if (!key || !agent) return send(503, { error: 'Voice is not set up' });

  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (!allowed(ip)) {
    res.setHeader('Retry-After', '600');
    return send(429, { error: 'Too many conversations started. Try again in a few minutes.' });
  }

  const text = new URL(req.url, 'http://x').searchParams.get('mode') === 'text';
  try {
    const r = await fetch(`${API}/${text ? 'get-signed-url' : 'token'}?agent_id=${encodeURIComponent(agent)}`, {
      headers: { 'xi-api-key': key, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && text && d.signed_url) return send(200, { signedUrl: d.signed_url });
    if (r.ok && !text && d.token) return send(200, { token: d.token });
    console.error('[voice-token] upstream', r.status, d?.detail?.status || d?.detail?.code || 'unknown');
    return send(r.status === 429 ? 429 : 502, { error: 'Unable to start a conversation' });
  } catch (e) {
    console.error('[voice-token]', e?.name || 'error');
    return send(502, { error: 'Voice service unavailable' });
  }
}
