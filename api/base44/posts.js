/**
 * Vercel serverless: /api/base44/posts
 * GET: Fetch Post entities from Base44, map to KLIQ365 format
 * PUT: Update a Post entity in Base44
 *
 * Requires: BASE44_API_KEY and BASE44_APP_ID in Vercel env
 */

const APP_ID = process.env.BASE44_APP_ID || '695eab699f5990ca79e47683';
const API_KEY = process.env.BASE44_API_KEY;
const BASE_URL = `https://app.base44.com/api/apps/${APP_ID}`;

function getHeaders() {
  return {
    'api_key': API_KEY,
    'Content-Type': 'application/json',
  };
}

function formatRelative(iso) {
  try {
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return '1m';
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return `${Math.floor(diff / 86400)}d`;
  } catch {
    return '1m';
  }
}

/** Map Base44 Post entity to KLIQ365 feed post format */
function mapToFeedPost(raw, index) {
  const id = raw.id || raw._id || `b44_post_${index + 1}`;
  const images = raw.images;
  const imgArr = Array.isArray(images) ? images : (typeof images === 'string' ? [images] : []);
  const videoUrl = raw.video_url;
  const media = [];
  imgArr.forEach((url) => media.push({ type: 'image', url }));
  if (videoUrl) {
    media.push({ type: 'video', url: videoUrl, thumbnail: raw.thumbnail || videoUrl });
  }
  const reactions = raw.reactions;
  const likes = typeof reactions === 'number' ? reactions : (reactions?.like ?? 0);

  return {
    id,
    user: {
      name: raw.author_name || 'Anonymous',
      username: raw.author_email?.split('@')[0] || 'user',
      avatar: raw.author_photo_url || '',
      verified: false,
    },
    content: raw.content || '',
    media: media.length ? media : undefined,
    likes: likes || 0,
    comments: 0,
    shares: raw.shares_count ?? 0,
    views: 0,
    timestamp: raw.created_date || raw.createdAt ? formatRelative(raw.created_date || raw.createdAt) : '1m',
    location: raw.location || undefined,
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

  if (req.method === 'GET') {
    try {
      const url = `${BASE_URL}/entities/Post`;
      const resp = await fetch(url, { headers: getHeaders() });
      const data = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        return res.status(resp.status).json({
          error: 'Base44 request failed',
          message: data.message || data.error || `HTTP ${resp.status}`,
        });
      }

      const items = Array.isArray(data) ? data : data.results || data.items || data.data || [];
      const posts = items.map((item, i) => mapToFeedPost(item, i));

      return res.status(200).json({ posts, raw: items });
    } catch (err) {
      console.error('Base44 fetch error:', err);
      return res.status(500).json({
        error: 'Fetch failed',
        message: err.message || 'Unknown error',
      });
    }
  }

  if (req.method === 'PUT') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const { entityId, ...updateData } = body;

      if (!entityId) {
        return res.status(400).json({ error: 'entityId required' });
      }

      const url = `${BASE_URL}/entities/Post/${entityId}`;
      const resp = await fetch(url, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(updateData),
      });

      const data = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        return res.status(resp.status).json({
          error: 'Base44 update failed',
          message: data.message || data.error || `HTTP ${resp.status}`,
        });
      }

      return res.status(200).json(data);
    } catch (err) {
      console.error('Base44 update error:', err);
      return res.status(500).json({
        error: 'Update failed',
        message: err.message || 'Unknown error',
      });
    }
  }

  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'Method not allowed' });
}
