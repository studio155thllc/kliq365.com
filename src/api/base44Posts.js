/**
 * Base44 Post entity API client.
 * Fetches from /api/base44/posts (serverless proxy) - API key stays server-side.
 *
 * Filterable Base44 fields: content, images, video_url, video_quality, stream_codec,
 * audio_url, audio_name, duet_parent_id, author_name, author_email, author_photo_url,
 * reactions, shares_count, space, imported_from, original_url, ai_summary, ai_tags,
 * ai_sentiment, ai_category, is_public, visibility
 */

// Always use the canonical non-www origin to avoid CORS issues
// when the browser lands on www.kliq365.com before the redirect fires.
function getCanonicalOrigin() {
  if (typeof window === 'undefined') return '';
  const { protocol, hostname, port } = window.location;
  // Force remove www to prevent redirects that break CORS preflight
  const canonical = hostname.replace(/^www\./, '');
  const origin = `${protocol}//${canonical}${port ? `:${port}` : ''}`;
  // Double-check: if we're on www, ensure we use non-www
  if (hostname.startsWith('www.')) {
    console.warn('Detected www domain, using canonical origin:', origin);
  }
  return origin;
}

// Get base URL - always use canonical (non-www) origin
const BASE = typeof window !== 'undefined' ? getCanonicalOrigin() : '';

/**
 * Fetch Post entities from Base44 (via proxy).
 * @param {Object} [params] - Optional filters as query params
 * @returns {Promise<{ posts: Array, raw?: Array }>}
 */
export async function fetchPostEntities(params = {}) {
  const qs = new URLSearchParams(params).toString();
  // Ensure we always use canonical (non-www) origin
  const baseUrl = BASE || (typeof window !== 'undefined' ? getCanonicalOrigin() : '');
  const url = `${baseUrl}/api/base44/posts${qs ? `?${qs}` : ''}`;
  
  try {
    const res = await fetch(url, { 
      headers: { 'Content-Type': 'application/json' },
      // Don't follow redirects - if API doesn't exist, fail gracefully
      redirect: 'error'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || data.error || `Failed to fetch posts: ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  } catch (err) {
    // Handle network errors, CORS errors, and 503s gracefully
    if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
      const networkErr = new Error('Network error - API endpoint may not be available');
      networkErr.status = 0;
      networkErr.isNetworkError = true;
      throw networkErr;
    }
    throw err;
  }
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
