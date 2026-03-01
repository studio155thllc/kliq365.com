/**
 * Vercel serverless: GET /api/version
 * Returns deploy id so the frontend can detect stale tabs.
 * Single deploy = same commit for frontend and API.
 */
export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    deployId: process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || null,
  });
}
