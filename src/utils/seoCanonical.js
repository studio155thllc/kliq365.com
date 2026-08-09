const ORIGIN = 'https://kliq365.com';

const EXACT_INDEXABLE_PATHS = new Set([
  '/',
  '/showcase',
  '/blog',
  '/official',
  '/trust',
  '/appeals',
  '/accessibility',
  '/your-privacy-rights',
  '/privacy-addendum',
  '/law-enforcement',
  '/privacy',
  '/consumer-health-privacy',
  '/terms',
  '/community',
  '/help',
  '/careers',
  '/advertising',
  '/ad-choices',
  '/cookies',
  '/copyright',
  '/more',
  '/games',
  '/kliqtube',
  '/studio',
  '/studio/music',
  '/radio',
  '/collections',
  '/kliq-pro',
  '/dating',
  '/live-streaming-platform',
  '/short-form-video-platform',
  '/social-media-marketplace',
  '/creator-tools',
  '/social-gaming-platform',
  '/community-platform',
  '/messaging-platform',
  '/creator-monetization-platform',
  '/instagram-alternative',
  '/tiktok-alternative',
  '/facebook-alternative',
  '/snapchat-alternative',
  '/bigo-live-alternative',
]);

function normalizePath(pathname) {
  if (!pathname || typeof pathname !== 'string') return '/';
  let normalized = pathname.split('?')[0].split('#')[0] || '/';
  normalized = normalized.replace(/\/{2,}/g, '/');
  if (normalized.length > 1 && normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized || '/';
}

function isDynamicIndexablePath(pathname) {
  // Keep dynamic indexing narrow to prevent low-quality/private app URLs in GSC.
  return pathname.startsWith('/blog/');
}

const NOINDEX_PREFIXES = [
  '/api',
  '/admin',
  '/settings',
  '/messages',
  '/notifications',
  '/call',
  '/live/room',
  '/groups/room',
  '/games/chess',
  '/user/',
  '/profile',
];

export function isIndexablePath(pathname) {
  const normalized = normalizePath(pathname);
  if (EXACT_INDEXABLE_PATHS.has(normalized) || isDynamicIndexablePath(normalized)) {
    return true;
  }
  if (NOINDEX_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return false;
  }
  return false;
}

export function getCanonicalPath(pathname) {
  const normalized = normalizePath(pathname);
  if (EXACT_INDEXABLE_PATHS.has(normalized) || isDynamicIndexablePath(normalized)) {
    return normalized;
  }
  return '/';
}

export function getCanonicalUrl(pathname) {
  return `${ORIGIN}${getCanonicalPath(pathname)}`;
}

/** Static marketing/app paths for sitemap.xml (excludes dynamic /blog/:slug — add via blog slugs). */
export function getIndexableStaticPaths() {
  return [...EXACT_INDEXABLE_PATHS].sort((a, b) => {
    if (a === '/') return -1;
    if (b === '/') return 1;
    return a.localeCompare(b);
  });
}

export { ORIGIN };
