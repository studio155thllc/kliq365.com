/**
 * Use this for avatar/cover URLs so private Vercel Blob URLs are loaded via /api/serve-blob.
 * Public URLs and non-blob URLs are returned unchanged.
 * @param {string} [url]
 * @returns {string} URL to use in <img src={...} />
 */
export function blobDisplayUrl(url) {
  if (!url || typeof url !== 'string') return url || '';
  if (url.includes('private.blob.vercel-storage.com')) {
    return `/api/serve-blob?url=${encodeURIComponent(url)}`;
  }
  return url;
}
