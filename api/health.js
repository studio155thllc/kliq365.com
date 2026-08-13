import { proxyApi, corsHeaders } from './_lib/proxyBackend.js';

/** Dedicated /api/health → Express (scale gate probe). */
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    corsHeaders(res);
    return res.status(204).end();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    corsHeaders(res);
    return res.status(405).json({ message: 'Method not allowed' });
  }
  await proxyApi(req, res, '/health');
}
