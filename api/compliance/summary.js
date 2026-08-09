import { proxyApi, corsHeaders } from '../_lib/proxyBackend.js';

/** Public readiness summary — proxies to Express KliqTrust. */
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    corsHeaders(res);
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    corsHeaders(res);
    return res.status(405).json({ message: 'Method not allowed' });
  }
  await proxyApi(req, res, '/compliance/summary');
}
