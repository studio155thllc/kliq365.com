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
      message:
        'Sign-in service is not configured. On Vercel: Project → Settings → Environment Variables → add KLIQ365_BACKEND_URL (e.g. your Railway URL https://YOUR-SERVICE.up.railway.app with no trailing slash). Enable it for Production, save, then Redeploy. Or set VITE_API_URL at build time to point the browser straight at your API (see .env.example).',
    });
  }

  const suffix = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  let qs = '';
  if (typeof req.url === 'string' && req.url.includes('?')) {
    qs = req.url.slice(req.url.indexOf('?'));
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
      message: 'Could not reach the API server. Check KLIQ365_BACKEND_URL and that the backend is running.',
      error: String(err?.message || err),
    });
  }
}
