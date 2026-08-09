/**
 * KLIQ365 service worker kill-switch.
 * We do not cache the SPA here — stale /assets/* hashes after deploy break lazy routes.
 * Any previous SW installs are unregistered and Cache Storage is cleared on activate.
 */
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(Promise.resolve());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      } catch (_) {
        /* ignore */
      }
      try {
        await self.registration.unregister();
      } catch (_) {
        /* ignore */
      }
      try {
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clients) {
          if (client.url && 'navigate' in client) {
            client.navigate(client.url);
          }
        }
      } catch (_) {
        /* ignore */
      }
    })()
  );
});

// Never intercept fetches — network only.
self.addEventListener('fetch', () => {});
