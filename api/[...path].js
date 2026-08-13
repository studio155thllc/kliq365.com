import { proxyApi, corsHeaders } from './_lib/proxyBackend.js';
import { resolveProxyPath } from './_lib/resolveProxyPath.js';

/**
 * Catch-all API proxy to Express. Path is resolved from query or req.url
 * (Vercel [...path] query population is unreliable for Vite projects).
 */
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
      code: 'MISSING_API_PATH',
      message:
        'Missing API path. Prefer vercel.json rewrite to /api/k365-proxy?path=..., or call a dedicated route.',
    });
  }
  await proxyApi(req, res, `/${path}`);
}
