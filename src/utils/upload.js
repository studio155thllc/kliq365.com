import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_MAX_MB } from '@/constants/profileUpload';
import { getAuthToken } from '@/lib/authToken';

/**
 * Client helper: upload a File to /api/upload (Vercel Blob).
 * Use as uploadFile in Profile/Members or any component that needs to send files.
 *
 * @param {File} file
 * @param {string} [baseUrl] - Optional base URL (defaults to current origin).
 * @returns {Promise<string>} - Public URL of the uploaded file.
 */
export async function uploadFile(file, baseUrl = '') {
  const defaultBase = typeof window !== 'undefined'
    ? (import.meta.env?.VITE_API_URL?.replace(/\/api\/?$/, '') || window.location.origin)
    : '';
  const base = baseUrl || defaultBase;
  const join = (path) => `${base}${path}`.replace(/([^:]\/)\/+/g, '$1');

  const post = (path) => {
    const formData = new FormData();
    formData.append('file', file);
    const headers = {};
    if (typeof window !== 'undefined') {
      const token = getAuthToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(join(path), {
      method: 'POST',
      body: formData,
      headers,
    });
  };

  let res = await post('/api/upload');
  // Local Express requires JWT for /api/upload; registration has no token yet.
  if (res.status === 401) {
    res = await post('/api/upload/register-avatar');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.message || err.error || `Upload failed: ${res.status}`);
  }

  const data = await res.json();
  if (!data.url) throw new Error('No URL in upload response');
  return data.url;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/**
 * Registration: upload to Blob/hosted URL when possible; otherwise embed for offline-only signup.
 * Server-side registration accepts only http(s) URLs — data URLs stay client-local (IndexedDB).
 */
export async function uploadRegistrationPhoto(file) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose an image (JPEG, PNG, WebP, or GIF)');
  }
  if (file.size > PROFILE_PHOTO_MAX_BYTES) {
    throw new Error(`Image must be under ${PROFILE_PHOTO_MAX_MB} MB`);
  }
  try {
    return await uploadFile(file);
  } catch (e) {
    const msg = (e?.message || '').toLowerCase();
    // Genuine problems with the file itself should surface to the user.
    if (msg.includes('only jpeg') || msg.includes('400') || msg.includes('413') || msg.includes('entity too large')) {
      throw e;
    }
    // Upload storage unavailable (e.g. Blob not configured): return null so the
    // caller registers against the API and the server assigns a default avatar,
    // instead of creating a browser-only account from an embedded data URL.
    return null;
  }
}

// Kept for callers that still want an inline preview data URL.
export { readFileAsDataUrl };
