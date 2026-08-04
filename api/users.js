/**
 * Dedicated /api/users proxy — avoids hard 404 when catch-all / rewrite miss on Vercel.
 */
import { proxyApi, corsHeaders } from './_lib/proxyBackend.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    corsHeaders(res);
    return res.status(204).end();
  }
  await proxyApi(req, res, '/users');
}
