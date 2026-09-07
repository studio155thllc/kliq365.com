import { proxyApi, corsHeaders } from './_lib/proxyBackend.js';
import { resolveProxyPath } from './_lib/resolveProxyPath.js';

/**
 * Single Express proxy for Hobby plan (≤12 serverless functions).
 * vercel.json rewrites /api/health, /api/users, etc. → here with ?path=
 *
 * Special: path=backend-status runs a local diagnostic (no Express required).
 */
async function backendStatus(req, res) {
  corsHeaders(res);
  const base = (process.env.KLIQ365_BACKEND_URL || '').trim().replace(/\/$/, '');
  const out = {
    ok: false,
    vercel_commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
    backend_url_configured: Boolean(base),
    backend_host: null,
    upstream_health_status: null,
    gate: { mongo_ok: null, redis_ok: null, degraded: null },
    next_steps: [],
  };

  if (!base) {
    out.next_steps.push(
      'Set KLIQ365_BACKEND_URL on Vercel to your Railway origin, then Redeploy.'
    );
    return res.status(503).json(out);
  }

  try {
    out.backend_host = new URL(base).host;
  } catch {
    out.next_steps.push('KLIQ365_BACKEND_URL is not a valid URL.');
    return res.status(503).json(out);
  }

  if (/your-service|YOUR-SERVICE|example\.|localhost/i.test(base)) {
    out.next_steps.push(
      'KLIQ365_BACKEND_URL is still a placeholder. Deploy Express on Railway, set the real https://….up.railway.app origin on Vercel (Production), then Redeploy.'
    );
    return res.status(503).json(out);
  }

  try {
    const upstream = await fetch(`${base}/api/health?deep=1`, { method: 'GET' });
    const text = await upstream.text();
    out.upstream_health_status = upstream.status;
    if (/Application not found/i.test(text)) {
      out.next_steps.push(
        'Railway returned Application not found — redeploy API on Railway and update KLIQ365_BACKEND_URL.'
      );
      return res.status(503).json(out);
    }
    if (upstream.status === 502 || /Application failed to respond/i.test(text)) {
      out.next_steps.push(
        'Railway app is not responding (502). Open Railway → Deployments → check Build/Deploy logs for the latest commit; ensure start command is node backend/server.js and MONGODB_URI/REDIS_URL/JWT_SECRET are set.'
      );
      return res.status(503).json(out);
    }
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      out.next_steps.push('Upstream /api/health did not return JSON.');
      return res.status(502).json(out);
    }
    out.gate.mongo_ok = json.mongo_ok ?? null;
    out.gate.redis_ok = json.redis_ok ?? null;
    out.gate.degraded = json.degraded ?? null;
    out.ok = Boolean(json.ok) && json.mongo_ok === true && json.redis_ok === true;
    if (!json.mongo_ok) {
      out.next_steps.push('Set MONGODB_URI on Railway; allow Railway IPs in Atlas Network Access.');
    }
    if (!json.redis_ok) {
      out.next_steps.push('Set REDIS_URL on Railway (Upstash / Redis Cloud).');
    }
    if (out.ok) out.next_steps.push('Scale gate passed.');
    return res.status(out.ok ? 200 : 503).json(out);
  } catch (err) {
    out.next_steps.push(`Upstream fetch failed: ${err?.message || err}`);
    return res.status(502).json(out);
  }
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    corsHeaders(res);
    return res.status(204).end();
  }
  const path = resolveProxyPath(req, 'path');
  if (!path) {
    corsHeaders(res);
    return res.status(400).json({
      ok: false,
      code: 'MISSING_PROXY_PATH',
      message: 'Missing proxy path. Example: /api/k365-proxy?path=health',
    });
  }
  if (path === 'backend-status') {
    return backendStatus(req, res);
  }
  await proxyApi(req, res, `/${path}`);
}
