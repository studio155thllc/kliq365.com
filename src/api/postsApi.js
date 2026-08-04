/**
 * Post API client for KLIQ365.
 * Fetches from /api/posts (serverless proxy or backend API).
 */

import { getApiBaseUrl } from '@/api/standaloneClient';

// Always use the canonical non-www origin to avoid CORS issues
// when the browser lands on www.kliq365.com before the redirect fires.
export function getCanonicalOrigin() {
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

function apiRoot() {
  return getApiBaseUrl() || (typeof window !== 'undefined' ? `${getCanonicalOrigin()}/api` : '');
}

function authHeaders(extra = {}) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  try {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch (_) {
    /* ignore */
  }
  return headers;
}

/** Fetch posts from KLIQ365 backend (via /api/posts). Supports limit + cursor pagination. */
export async function fetchPostEntities(params = {}) {
  const qs = new URLSearchParams();
  if (params.limit != null) qs.set('limit', String(params.limit));
  if (params.cursor) qs.set('cursor', String(params.cursor));
  // Allow any extra query keys
  for (const [k, v] of Object.entries(params)) {
    if (k === 'limit' || k === 'cursor' || v == null) continue;
    qs.set(k, String(v));
  }
  const q = qs.toString();
  const url = `${apiRoot()}/posts${q ? `?${q}` : ''}`;

  try {
    const res = await fetch(url, {
      headers: authHeaders(),
      redirect: 'error',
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
    if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
      const networkErr = new Error('Network error - API endpoint may not be available');
      networkErr.status = 0;
      networkErr.isNetworkError = true;
      throw networkErr;
    }
    throw err;
  }
}

/** Create a post on the backend (requires auth). */
export async function createPostEntity({ content = '', media = [], visibility = 'public' } = {}) {
  const url = `${apiRoot()}/posts`;
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ content, media, visibility }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `Failed to create post: ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

/** Public user directory. */
export async function fetchUsersList() {
  const url = `${apiRoot()}/users`;
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' } });
  const data = await res.json().catch(() => []);
  if (!res.ok) {
    const err = new Error(
      (data && data.message) || `Failed to fetch users: ${res.status}`
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return Array.isArray(data) ? data : [];
}

/** Update a post via KLIQ365 backend (via /api/posts). */
export async function updatePostEntity(entityId, updateData) {
  const url = `${apiRoot()}/posts`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: authHeaders(),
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
