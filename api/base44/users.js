/**
 * Vercel serverless: /api/base44/users
 * GET: Fetch User entities from Base44 (exportUsers - admin export)
 *
 * Requires: BASE44_API_KEY and BASE44_APP_ID in Vercel env
 */

const APP_ID = process.env.BASE44_APP_ID || '695eab699f5990ca79e47683';
const API_KEY = process.env.BASE44_API_KEY;
const BASE_URL = `https://app.base44.com/api/apps/${APP_ID}`;

function getHeaders() {
  return {
    api_key: API_KEY,
    'Content-Type': 'application/json',
  };
}

/** Map Base44 User entity to KLIQ365 user format */
function mapToUser(raw, index) {
  const id = raw.id || raw._id || `b44_user_${index + 1}`;
  const email = raw.email || raw.user_email || '';
  const username = (raw.username || email?.split('@')[0] || 'user').toLowerCase();
  return {
    id,
    username,
    name: raw.name || raw.display_name || username,
    displayName: raw.display_name || raw.name || username,
    email,
    avatar: raw.profile_photo_url || raw.avatar || raw.profile_photo || '',
    coverPhotoUrl: raw.cover_photo_url || raw.cover_photo || '',
    bio: raw.bio || '',
    location: raw.location || '',
    website: raw.website || '',
    role: raw.role || 'user',
    verified: !!raw.verified,
    created_date: raw.created_date || raw.createdAt,
    updated_date: raw.updated_date || raw.updatedAt,
    mutuals: raw.mutuals ?? 0,
  };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (!API_KEY) {
    return res.status(503).json({
      error: 'Base44 not configured',
      message: 'Set BASE44_API_KEY and BASE44_APP_ID in Vercel environment variables.',
    });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const url = `${BASE_URL}/entities/User`;
    const resp = await fetch(url, { headers: getHeaders() });
    const data = await resp.json().catch(() => ({}));

    if (!resp.ok) {
      return res.status(resp.status).json({
        error: 'Base44 request failed',
        message: data.message || data.error || `HTTP ${resp.status}`,
      });
    }

    const items = Array.isArray(data) ? data : data.results || data.items || data.data || [];
    const users = items.map((item, i) => mapToUser(item, i));

    return res.status(200).json({ users, raw: items, count: users.length });
  } catch (err) {
    console.error('Base44 users fetch error:', err);
    return res.status(500).json({
      error: 'Fetch failed',
      message: err?.message || 'Unknown error',
    });
  }
}
