/**
 * Single source of truth for SPA paths used by:
 * - Vercel Edge middleware (hard HTTP 404 vs pass-through)
 * - src/App.jsx (feature / comparison / legal route sets)
 *
 * When you add a public or shell route in App.jsx / DesktopApp / MobileApp,
 * update this file in the same change. Run: `npm run check:routes`
 */

/** Exact public paths (no trailing slash). */
export const EXACT_SPA_PATHS = [
  '/',
  '/showcase',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/official',
  '/verify',
  '/trust',
  '/radio',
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
  '/blog',
  '/games',
  '/kliqtube',
  '/studio',
  '/collections',
  '/kliq-pro',
  '/dating',
];

/** SEO landing pages rendered by FeatureLandingPage. */
export const FEATURE_LANDING_SLUGS = [
  'live-streaming-platform',
  'short-form-video-platform',
  'social-media-marketplace',
  'creator-tools',
  'social-gaming-platform',
  'community-platform',
  'messaging-platform',
  'creator-monetization-platform',
];

/** SEO comparison pages rendered by ComparisonLandingPage. */
export const COMPARISON_LANDING_SLUGS = [
  'instagram-alternative',
  'tiktok-alternative',
  'facebook-alternative',
  'snapchat-alternative',
  'bigo-live-alternative',
];

/** Legal pages under LegalPage. */
export const LEGAL_PATHS = [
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
];

/**
 * Prefix routes: path === prefix OR path.startsWith(prefix + '/').
 * Covers nested rooms, studio sections, blog posts, etc.
 */
export const SPA_PREFIXES = [
  '/api',
  '/admin',
  '/user',
  '/messages',
  '/live',
  '/groups',
  '/games',
  '/kliqtube',
  '/studio',
  '/collections',
  '/kliq-pro',
  '/dating',
  '/radio',
  '/call',
  '/blog',
];

/** First path segment for logged-in shell (DesktopApp / MobileApp pathToPage). */
export const SHELL_FIRST_SEGMENTS = [
  'home',
  'profile',
  'messages',
  'notifications',
  'discover',
  'reels',
  'live',
  'marketplace',
  'gaming',
  'groups',
  'jobs',
  'events',
  'saved',
  'page',
];

/** Sidebar product tabs (stay inside app shell — not standalone full-page routes). */
export const PRODUCT_TAB_SEGMENTS = [
  'studio',
  'kliqtube',
  'collections',
  'dating',
  'radio',
  'kliq-pro',
  'games',
];

/**
 * Guest visits to these paths should go to login (with return URL), not marketing.
 * Public profile share links (/user/:name) stay open.
 * @param {string} pathname
 */
export function isAuthRequiredProductPath(pathname) {
  const path = pathname || '';
  if (!path || path === '/') return false;
  if (/^\/user\/[^/]+\/?$/.test(path)) return false;
  const first = path.replace(/^\//, '').split('/')[0]?.toLowerCase() || '';
  if (SHELL_FIRST_SEGMENTS.includes(first)) return true;
  if (PRODUCT_TAB_SEGMENTS.includes(first)) return true;
  if (first === 'admin' || first === 'call') return true;
  return false;
}

/**
 * Bot / probe paths that should hard-404 even if we later fail-open unknowns.
 * Kept as a deny list so SEO junk never soft-200s.
 */
export const HARD_404_PATTERNS = [
  /^\/wp-/i,
  /^\/wordpress/i,
  /^\/phpmyadmin/i,
  /^\/\.env/i,
  /^\/vendor\//i,
  /^\/cgi-bin/i,
  /\.(?:php|asp|aspx|jsp|cgi)$/i,
];

/** Legacy → canonical path map (301). Keys are normalized lowercase paths. */
export const LEGACY_REDIRECTS = {
  '/home': '/',
  '/resources/keyword-guide': '/help',
  '/pricing/enterprise': '/showcase',
  '/careers/open-positions': '/careers',
  '/docs/api-reference': '/help',
  '/docs/v1/endpoints': '/help',
  '/external/broken-resource': '/community',
  '/old/page1': '/showcase',
  '/services/consulting': '/help',
  '/docs/getting-started': '/help',
  '/products/old-feature': '/showcase',
  '/products/dashboard': '/studio',
  '/products/pricing': '/showcase',
  '/docs/api': '/help',
  '/landing/promo-2024': '/showcase',
  '/landing/new': '/showcase',
};

/** Prefix legacy redirects (path === p || path.startsWith(p + '/')). */
export const LEGACY_PREFIX_REDIRECTS = [
  { prefix: '/old', to: '/showcase' },
  { prefix: '/about', to: '/community' },
  { prefix: '/portfolio', to: '/showcase' },
  { prefix: '/services', to: '/help' },
  { prefix: '/products', to: '/showcase' },
  { prefix: '/docs', to: '/help' },
  { prefix: '/landing', to: '/showcase' },
];

export function normalizePathname(pathname) {
  if (!pathname || pathname === '/') return '/';
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1);
  return pathname;
}

function matchesPrefix(path, prefix) {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * True when Edge middleware should pass the request to the SPA (or API),
 * instead of returning a hard HTTP 404.
 */
export function isAllowedSpaPath(pathname) {
  const path = normalizePathname(pathname);

  if (EXACT_SPA_PATHS.includes(path)) return true;

  for (const slug of FEATURE_LANDING_SLUGS) {
    if (path === `/${slug}`) return true;
  }
  for (const slug of COMPARISON_LANDING_SLUGS) {
    if (path === `/${slug}`) return true;
  }

  if (path.startsWith('/@')) return true;

  for (const prefix of SPA_PREFIXES) {
    if (matchesPrefix(path, prefix)) return true;
  }

  const first = path.replace(/^\//, '').split('/')[0]?.toLowerCase() ?? '';
  if (!first) return true;
  if (SHELL_FIRST_SEGMENTS.includes(first)) return true;

  return false;
}

export function isHard404Probe(pathname) {
  const path = normalizePathname(pathname);
  return HARD_404_PATTERNS.some((re) => re.test(path));
}

export function getLegacyRedirectPath(pathname) {
  const p = normalizePathname(pathname).toLowerCase();
  if (Object.prototype.hasOwnProperty.call(LEGACY_REDIRECTS, p)) {
    return LEGACY_REDIRECTS[p];
  }
  for (const { prefix, to } of LEGACY_PREFIX_REDIRECTS) {
    if (p === prefix || p.startsWith(`${prefix}/`)) return to;
  }
  return null;
}

/**
 * All exact public paths derived from the registry (for sitemap / checks).
 */
export function allExactPublicPaths() {
  const out = new Set(EXACT_SPA_PATHS);
  for (const p of LEGAL_PATHS) out.add(p);
  for (const s of FEATURE_LANDING_SLUGS) out.add(`/${s}`);
  for (const s of COMPARISON_LANDING_SLUGS) out.add(`/${s}`);
  return [...out].sort();
}
