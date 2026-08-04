import { proxyApi, corsHeaders } from './_lib/proxyBackend.js';

/**
 * Catch-all API proxy to Express backend for Hobby plan limits.
 * Keeps custom serverless handlers (upload/blob/ai/agora/posts/users/version/ok) as dedicated files.
 */
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    corsHeaders(res);
    return res.status(204).end();
  }
  const parts = req.query?.path;
  const path = Array.isArray(parts) ? parts.join('/') : String(parts || '').trim();
  if (!path) {
    corsHeaders(res);
    return res.status(400).json({ message: 'Missing API path' });
  }
  await proxyApi(req, res, `/${path}`);
}
