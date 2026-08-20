import { next } from '@vercel/edge';
import {
  getLegacyRedirectPath,
  isAllowedSpaPath,
  isHard404Probe,
  normalizePathname,
} from './shared/spaRouteRegistry.js';

/**
 * Edge gate for the Vite SPA:
 * - Legacy redirects (301)
 * - Bot/probe deny-list → hard 404
 * - Allowed routes from shared/spaRouteRegistry.js → SPA
 * - Unknown paths → hard 404 (SEO), but registry is the only allowlist to maintain
 */

const STATIC_EXT =
  /\.(?:js|mjs|css|map|png|jpe?g|gif|svg|ico|webp|woff2?|ttf|eot|json|xml|txt|webmanifest|html|wasm|mp4|webm|mp3|wav|pdf)$/i;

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
  return STATIC_EXT.test(pathname);
}

function isIndexPageDuplicate(pathname) {
  const p = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const lower = p.toLowerCase();
  return lower === '/index.html' || lower === '/index.php';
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

function notFoundResponse() {
  return new Response(NOT_FOUND_HTML, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy':
        "frame-ancestors 'none'; default-src 'self'; base-uri 'self'; object-src 'none';",
    },
  });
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

  // Bot probes always hard-404 (never soft-200 via SPA).
  if (isHard404Probe(pathname)) {
    return notFoundResponse();
  }

  if (isAllowedSpaPath(pathname)) {
    return next();
  }

  return notFoundResponse();
}

export const config = {
  matcher: ['/((?!assets/|static/|_next/|_vercel/|\\.well-known/).*)'],
};

// Re-export for tests / tooling (Edge ignores unused exports).
export { normalizePathname, isAllowedSpaPath };
