/**
 * Vercel serverless function: GET /api/ok
 * Returns { ok: true } for health checks or readiness probes.
 * If CRON_SECRET is set in env, requires: Authorization: Bearer <CRON_SECRET>
 */
export default function handler(req, res) {
  if (process.env.CRON_SECRET) {
    const auth = req.headers.authorization || req.headers.Authorization;
    if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
      res.status(401).end('Unauthorized');
      return;
    }
  }
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json({ ok: true });
}
