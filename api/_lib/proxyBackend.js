/**
 * Proxy browser calls from Vercel `/api/*` to the real Express API (separate host).
 * Without this, POST /api/auth/login hits the SPA rewrite and returns HTTP 405.
 */

export function corsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,POST,PATCH,PUT,DELETE,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Accept, X-CSRF-Token, X-Api-Version'
  );
  res.setHeader('Access-Control-Max-Age', '86400');
}

function looksLikeDeadRailway(status, text) {
  if (status === 404 && /Application not found/i.test(text || '')) return true;
  if (/x-railway-fallback/i.test(text || '')) return true;
  return false;
}

/**
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 * @param {string} apiPath path after `/api`, e.g. `/auth/login`
 */
export async function proxyApi(req, res, apiPath) {
  corsHeaders(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const base = (process.env.KLIQ365_BACKEND_URL || '').trim().replace(/\/$/, '');
  if (!base) {
    return res.status(503).json({
      ok: false,
      code: 'BACKEND_URL_MISSING',
      message:
        'KLIQ365_BACKEND_URL is not set on Vercel. Project → Settings → Environment Variables → add your Railway origin (https://YOUR-SERVICE.up.railway.app, no trailing slash), enable Production, then Redeploy.',
    });
  }

  const suffix = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  let qs = '';
  if (typeof req.url === 'string' && req.url.includes('?')) {
    // Keep only upstream-relevant query; drop Vercel rewrite helper `path=`
    const incoming = new URL(req.url, 'http://localhost');
    incoming.searchParams.delete('path');
    const kept = incoming.searchParams.toString();
    qs = kept ? `?${kept}` : '';
  }
  const targetUrl = `${base}/api${suffix}${qs}`;

  /** @type {Record<string, string>} */
  const headers = {};
  const incomingCt = req.headers['content-type'];
  if (incomingCt) headers['Content-Type'] = incomingCt;
  else if (!['GET', 'HEAD'].includes(req.method)) headers['Content-Type'] = 'application/json';

  const auth = req.headers.authorization;
  if (auth) headers.Authorization = auth;

  /** @type {RequestInit} */
  const init = {
    method: req.method,
    headers,
  };

  if (req.method && ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
    if (req.body !== undefined && req.body !== null) {
      init.body =
        typeof req.body === 'string'
          ? req.body
          : Buffer.isBuffer(req.body)
            ? req.body
            : JSON.stringify(req.body);
    }
  }

  try {
    const upstream = await fetch(targetUrl, init);
    const text = await upstream.text();

    if (looksLikeDeadRailway(upstream.status, text)) {
      return res.status(503).json({
        ok: false,
        code: 'BACKEND_APP_NOT_FOUND',
        message:
          'KLIQ365_BACKEND_URL points at a Railway app that no longer exists (Application not found). Redeploy the API on Railway, copy the new public URL into Vercel env KLIQ365_BACKEND_URL, then Redeploy Vercel.',
        backend: base,
        target: targetUrl,
      });
    }

    const ct = upstream.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      try {
        return res.status(upstream.status).json(JSON.parse(text || '{}'));
      } catch {
        res.status(upstream.status);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.send(text);
      }
    }
    res.status(upstream.status);
    if (ct) res.setHeader('Content-Type', ct);
    return res.send(text);
  } catch (err) {
    console.error('[proxyApi]', targetUrl, err);
    return res.status(502).json({
      ok: false,
      code: 'BACKEND_UNREACHABLE',
      message: 'Could not reach the API server. Check KLIQ365_BACKEND_URL and that Railway is running.',
      error: String(err?.message || err),
      backend: base,
    });
  }
}
