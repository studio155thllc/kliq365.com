import { next } from '@vercel/edge';

/**
 * SPA routes that exist in the client router (see src/App.jsx + Desktop/Mobile shell).
 * Unknown paths return real HTTP 404 instead of 200 + index.html (soft 404 for SEO).
 */

const STATIC_EXT =
  /\.(?:js|mjs|css|map|png|jpe?g|gif|svg|ico|webp|woff2?|ttf|eot|json|xml|txt|webmanifest|html|wasm|mp4|webm|mp3|wav|pdf)$/i;

const EXACT_PATHS = new Set([
  '/',
  '/showcase',
  '/login',
  '/register',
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

/** First path segment for logged-in shell (pathToPage in DesktopApp / MobileApp). */
const SHELL_FIRST_SEGMENTS = new Set([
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
]);

function normalizePathname(pathname) {
  if (!pathname || pathname === '/') return '/';
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1);
  return pathname;
}

function isStaticLikePath(pathname) {
  if (
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/static/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/_vercel/') ||
    pathname.startsWith('/.well-known/')
  ) {
    return true;
  }
  if (STATIC_EXT.test(pathname)) return true;
  return false;
}

function matchesRoutePrefix(path, exact, withSubpaths) {
  if (path === exact) return true;
  if (withSubpaths && path.startsWith(`${exact}/`)) return true;
  return false;
}

function isAllowedSpaPath(pathname) {
  const path = normalizePathname(pathname);

  if (EXACT_PATHS.has(path)) return true;

  if (path.startsWith('/api')) return true;

  if (path.startsWith('/admin/')) return true;

  if (path.startsWith('/user/')) return true;

  if (matchesRoutePrefix(path, '/messages', true)) return true;

  if (matchesRoutePrefix(path, '/live', true)) return true;

  if (matchesRoutePrefix(path, '/groups', true)) return true;

  if (matchesRoutePrefix(path, '/games', true)) return true;

  if (matchesRoutePrefix(path, '/kliqtube', true)) return true;

  if (matchesRoutePrefix(path, '/studio', true)) return true;

  if (matchesRoutePrefix(path, '/collections', true)) return true;

  if (matchesRoutePrefix(path, '/kliq-pro', true)) return true;

  if (matchesRoutePrefix(path, '/dating', true)) return true;

  if (matchesRoutePrefix(path, '/radio', true)) return true;

  if (matchesRoutePrefix(path, '/call', true)) return true;
  if (matchesRoutePrefix(path, '/blog', true)) return true;
  if (path.startsWith('/@')) return true;

  const first = path.replace(/^\//, '').split('/')[0]?.toLowerCase() ?? '';
  if (!first) return true;

  if (SHELL_FIRST_SEGMENTS.has(first)) return true;

  return false;
}

const NOT_FOUND_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Page not found · KLIQ365</title>
  <meta name="description" content="This page does not exist on KLIQ365. Return to the home feed to continue browsing.">
  <meta name="robots" content="noindex, nofollow">
  <style>
    body { margin: 0; min-height: 100vh; font-family: system-ui, sans-serif; background: #0a0a0f; color: #e5e7eb; display: flex; align-items: center; justify-content: center; padding: 1.5rem; }
    .box { text-align: center; max-width: 28rem; }
    h1 { font-size: 1.25rem; font-weight: 600; margin: 0 0 0.5rem; }
    p { color: #9ca3af; margin: 0 0 1.25rem; font-size: 0.95rem; line-height: 1.5; }
    a { color: #818cf8; text-decoration: none; font-weight: 500; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="box">
    <h1>404 — Page not found</h1>
    <p>This URL is not part of KLIQ365. Check the address or return to the home feed.</p>
    <p><a href="/">Back to KLIQ365</a></p>
  </div>
</body>
</html>`;

/** Consolidate duplicate home URLs for SEO (same as canonical /). Must run before isStaticLikePath — .html paths are otherwise treated as static and served 200. */
function isIndexPageDuplicate(pathname) {
  const p = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const lower = p.toLowerCase();
  return lower === '/index.html' || lower === '/index.php';
}

function getLegacyRedirectPath(pathname) {
  const p = normalizePathname(pathname).toLowerCase();

  if (p === '/home') return '/';
  if (p === '/resources/keyword-guide') return '/help';
  if (p === '/pricing/enterprise') return '/showcase';
  if (p === '/careers/open-positions') return '/careers';
  if (p === '/docs/api-reference') return '/help';
  if (p === '/docs/v1/endpoints') return '/help';
  if (p === '/external/broken-resource') return '/community';
  if (p === '/old/page1') return '/showcase';
  if (p === '/old' || p.startsWith('/old/')) return '/showcase';
  if (p === '/about' || p.startsWith('/about/')) return '/community';
  if (p === '/portfolio' || p.startsWith('/portfolio/')) return '/showcase';
  if (p === '/services/consulting') return '/help';
  if (p === '/services' || p.startsWith('/services/')) return '/help';
  if (p === '/docs/getting-started') return '/help';
  if (p === '/products/old-feature') return '/showcase';
  if (p === '/products/dashboard') return '/studio';
  if (p === '/products/pricing') return '/showcase';
  if (p === '/products' || p.startsWith('/products/')) return '/showcase';
  if (p === '/docs/api') return '/help';
  if (p === '/docs' || p.startsWith('/docs/')) return '/help';
  if (p === '/landing/promo-2024') return '/showcase';
  if (p === '/landing/new') return '/showcase';
  if (p === '/landing' || p.startsWith('/landing/')) return '/showcase';

  return null;
}

export default function middleware(request) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next();
  }

  if (isIndexPageDuplicate(pathname)) {
    const dest = new URL(request.url);
    dest.pathname = '/';
    return Response.redirect(dest.toString(), 301);
  }

  const legacyRedirectPath = getLegacyRedirectPath(pathname);
  if (legacyRedirectPath) {
    const dest = new URL(request.url);
    dest.pathname = legacyRedirectPath;
    dest.search = '';
    return Response.redirect(dest.toString(), 301);
  }

  if (isStaticLikePath(pathname)) {
    return next();
  }

  if (isAllowedSpaPath(pathname)) {
    return next();
  }

  return new Response(NOT_FOUND_HTML, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "frame-ancestors 'none'; default-src 'self'; base-uri 'self'; object-src 'none';",
    },
  });
}

export const config = {
  matcher: ['/((?!assets/|static/|_next/|_vercel/|\\.well-known/).*)'],
};
