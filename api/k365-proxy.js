import { proxyApi, corsHeaders } from './_lib/proxyBackend.js';

/**
 * Stable proxy entrypoint for auth/calls/push paths that can conflict with
 * platform routing when mapped directly under /api/auth/*.
 */
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    corsHeaders(res);
    return res.status(204).end();
  }
  const raw = req.query?.path;
  const path = Array.isArray(raw) ? raw.join('/') : String(raw || '').trim();
  if (!path) {
    corsHeaders(res);
    return res.status(400).json({ message: 'Missing proxy path' });
  }
  await proxyApi(req, res, `/${path}`);
}
