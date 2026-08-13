import { proxyApi, corsHeaders } from './_lib/proxyBackend.js';
import { resolveProxyPath } from './_lib/resolveProxyPath.js';

/**
 * Stable proxy entrypoint. Prefer vercel.json rewrites:
 *   /api/health → /api/k365-proxy?path=health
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
      code: 'MISSING_PROXY_PATH',
      message: 'Missing proxy path. Use /api/k365-proxy?path=health (or a vercel rewrite).',
    });
  }
  await proxyApi(req, res, `/${path}`);
}
