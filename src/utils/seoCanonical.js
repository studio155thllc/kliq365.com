const ORIGIN = 'https://kliq365.com';

const EXACT_INDEXABLE_PATHS = new Set([
  '/',
  '/showcase',
  '/login',
  '/register',
  '/admin/export',
  '/admin/agents',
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
  '/collections',
  '/kliq-pro',
  '/dating',
  '/blog',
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
  return (
    pathname.startsWith('/live/room') ||
    pathname.startsWith('/groups/room') ||
    pathname.startsWith('/games/chess') ||
    pathname.startsWith('/call') ||
    pathname.startsWith('/studio/') ||
    pathname.startsWith('/blog/')
  );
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
