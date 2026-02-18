/**
 * Base44 User entity API client.
 * Fetches from /api/base44/users (serverless proxy) - API key stays server-side.
 * Used for admin export (exportUsers equivalent).
 */

const BASE = typeof window !== 'undefined' ? window.location.origin : '';

/**
 * Fetch User entities from Base44 (via proxy).
 * @returns {Promise<{ users: Array, raw?: Array, count: number }>}
 */
export async function fetchUserEntities() {
  const url = `${BASE}/api/base44/users`;
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' } });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.message || data.error || `Failed to fetch users: ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
