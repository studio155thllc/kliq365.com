import { corsHeaders } from './_lib/proxyBackend.js';

/**
 * Diagnose Vercel → Express wiring without exposing secrets.
 * GET /api/backend-status
 */
export default async function handler(req, res) {
  corsHeaders(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });

  const base = (process.env.KLIQ365_BACKEND_URL || '').trim().replace(/\/$/, '');
  const out = {
    ok: false,
    vercel_commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
    backend_url_configured: Boolean(base),
    backend_host: null,
    upstream_health_status: null,
    upstream_body: null,
    gate: {
      mongo_ok: null,
      redis_ok: null,
      degraded: null,
    },
    next_steps: [],
  };

  if (!base) {
    out.next_steps.push('Set KLIQ365_BACKEND_URL on Vercel to your Railway origin, then Redeploy.');
    return res.status(503).json(out);
  }

  try {
    out.backend_host = new URL(base).host;
  } catch {
    out.next_steps.push('KLIQ365_BACKEND_URL is not a valid URL.');
    return res.status(503).json(out);
  }

  try {
    const upstream = await fetch(`${base}/api/health?deep=1`, { method: 'GET' });
    const text = await upstream.text();
    out.upstream_health_status = upstream.status;
    if (/Application not found/i.test(text)) {
      out.next_steps.push(
        'Railway returned Application not found — redeploy backend/server.js on Railway and update KLIQ365_BACKEND_URL.'
      );
      return res.status(503).json(out);
    }
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      out.upstream_body = text.slice(0, 200);
      out.next_steps.push('Upstream /api/health did not return JSON.');
      return res.status(502).json(out);
    }
    out.gate.mongo_ok = json.mongo_ok ?? null;
    out.gate.redis_ok = json.redis_ok ?? null;
    out.gate.degraded = json.degraded ?? null;
    out.ok = Boolean(json.ok) && json.mongo_ok === true && json.redis_ok === true;
    if (!json.mongo_ok) out.next_steps.push('Set MONGODB_URI on Railway and ensure Atlas Network Access allows Railway IPs.');
    if (!json.redis_ok) out.next_steps.push('Set REDIS_URL on Railway (Upstash/Redis Cloud).');
    if (out.ok) out.next_steps.push('Scale gate passed.');
    return res.status(out.ok ? 200 : 503).json(out);
  } catch (err) {
    out.next_steps.push(`Upstream fetch failed: ${err?.message || err}`);
    return res.status(502).json(out);
  }
}
