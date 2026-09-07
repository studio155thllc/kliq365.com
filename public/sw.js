/**
 * KLIQ365 service worker — offline fallback only.
 *
 * Design constraint: earlier a caching SW pinned stale Vite /assets/* chunks after
 * deploys and broke lazy routes. To keep the app installable (PWA) WITHOUT that
 * risk, this SW deliberately DOES NOT cache JS/CSS/HTML chunks. It only:
 *   - precaches a tiny static shell (offline page + icons + manifest), and
 *   - serves offline.html when a navigation fails (no network).
 * Every other request (app chunks, images, API) passes straight through to the
 * network, so deploys are never served stale assets.
 */
const CACHE = 'kliq365-offline-v1';
const PRECACHE = [
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }

  // Only handle same-origin requests; never touch API calls or cross-origin.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Navigations: network-first, fall back to the offline page when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/offline.html', { ignoreSearch: true })),
    );
    return;
  }

  // Precached static shell (icons/manifest/offline): cache-first.
  if (PRECACHE.includes(url.pathname)) {
    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => cached || fetch(request)),
    );
    return;
  }

  // Everything else (hashed JS/CSS, images, fonts): passthrough — never cached.
});

// Allow the page to trigger immediate activation of an updated SW.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
