/**
 * Proxy /api/posts → Express backend (replaces empty stub that blocked the real feed).
 */
import { proxyApi, corsHeaders } from './_lib/proxyBackend.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    corsHeaders(res);
    return res.status(204).end();
  }
  await proxyApi(req, res, '/posts');
}
