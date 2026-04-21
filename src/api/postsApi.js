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

/** Fetch posts from KLIQ365 backend (via /api/posts). */
export async function fetchPostEntities(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const apiBase = getApiBaseUrl() || (typeof window !== 'undefined' ? `${getCanonicalOrigin()}/api` : '');
  const url = `${apiBase}/posts${qs ? `?${qs}` : ''}`;
  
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

/** Update a post via KLIQ365 backend (via /api/posts). */
export async function updatePostEntity(entityId, updateData) {
  const apiBase = getApiBaseUrl() || (typeof window !== 'undefined' ? `${getCanonicalOrigin()}/api` : '');
  const url = `${apiBase}/posts`;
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

