/**
 * Vercel Blob URL helpers.
 * Public blob URLs can be used directly in <img src={url} /> or <a href={url}>.
 * Append ?download=1 to force file download instead of opening in the browser.
 */

/**
 * Returns the download URL for a Vercel Blob (e.g. PDF, document).
 * Use as href for "Download" links.
 */
export function getBlobDownloadUrl(blobUrl: string): string {
  const url = new URL(blobUrl);
  url.searchParams.set('download', '1');
  return url.toString();
}
