/**
 * CDN & Image optimization utilities
 * Phase 2: Performance & Scalability
 * 
 * - Responsive image URLs (add params for CDN optimization)
 * - WebP/AVIF hints via Accept header
 * - Lazy-load friendly placeholders
 */

const KLIQ365_CDN = import.meta.env.VITE_CDN_URL || '';

/**
 * Get optimized image URL for CDN
 * @param {string} url - Original image URL
 * @param {Object} opts - { w, h, q, format }
 */
export function getOptimizedImageUrl(url, opts = {}) {
  if (!url || typeof url !== 'string') return url;
  const { w, h, q = 80, format } = opts;
  if (KLIQ365_CDN && url.startsWith('/')) {
    const params = new URLSearchParams();
    if (w) params.set('w', String(w));
    if (h) params.set('h', String(h));
    if (q) params.set('q', String(q));
    if (format) params.set('f', format);
    const qs = params.toString();
    return `${KLIQ365_CDN}${url}${qs ? `?${qs}` : ''}`;
  }
  return url;
}

/**
 * Generate srcset for responsive images
 */
export function getResponsiveSrcSet(baseUrl, widths = [320, 640, 960, 1280]) {
  if (!baseUrl) return '';
  return widths
    .map((w) => `${getOptimizedImageUrl(baseUrl, { w })} ${w}w`)
    .join(', ');
}

/**
 * Blur placeholder (low-quality base64 or CSS)
 */
export const BLUR_PLACEHOLDER = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4=';
