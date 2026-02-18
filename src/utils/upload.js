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
  const url = `${base}/api/upload`.replace(/([^:]\/)\/+/g, '$1');
  const formData = new FormData();
  formData.append('file', file);

  const headers = {};
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method: 'POST',
    body: formData,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.message || err.error || `Upload failed: ${res.status}`);
  }

  const data = await res.json();
  if (!data.url) throw new Error('No URL in upload response');
  return data.url;
}
