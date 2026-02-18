/**
 * Base44 Post entity API client.
 * Fetches from /api/base44/posts (serverless proxy) - API key stays server-side.
 *
 * Filterable Base44 fields: content, images, video_url, video_quality, stream_codec,
 * audio_url, audio_name, duet_parent_id, author_name, author_email, author_photo_url,
 * reactions, shares_count, space, imported_from, original_url, ai_summary, ai_tags,
 * ai_sentiment, ai_category, is_public, visibility
 */

const BASE = typeof window !== 'undefined' ? window.location.origin : '';

/**
 * Fetch Post entities from Base44 (via proxy).
 * @param {Object} [params] - Optional filters as query params
 * @returns {Promise<{ posts: Array, raw?: Array }>}
 */
export async function fetchPostEntities(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const url = `${BASE}/api/base44/posts${qs ? `?${qs}` : ''}`;
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `Failed to fetch posts: ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

/**
 * Update a Post entity in Base44 (via proxy).
 * @param {string} entityId - Base44 entity ID
 * @param {Object} updateData - Fields to update (content, images, video_url, etc.)
 * @returns {Promise<Object>}
 */
export async function updatePostEntity(entityId, updateData) {
  const url = `${BASE}/api/base44/posts`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entityId, ...updateData }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `Failed to update post: ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
