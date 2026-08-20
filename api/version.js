/**
 * Vercel serverless: GET /api/version
 * Returns deploy id so the frontend can detect stale tabs,
 * plus the Node.js runtime version for upgrade verification.
 */
export default function handler(req, res) {
  console.log('[api/version] process.version =', process.version);
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    deployId: process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || null,
    node: process.version,
  });
}
