// Public posts API for KLIQ365.
// Simple stub that returns an empty list until a real backend is wired up.

export default function handler(req, res) {
  // Basic CORS headers – public, no credentials
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With'
  );
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    // Preflight success
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    // Temporary stub response – just an empty list
    return res.status(200).json({ posts: [] });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

