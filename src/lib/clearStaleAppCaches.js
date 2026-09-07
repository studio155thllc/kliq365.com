/**
 * Clear service workers + Cache Storage so stale Vite hashed chunks cannot stick.
 */
export async function clearStaleAppCaches() {
  if (typeof window === 'undefined') return;
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch (_) {
    /* ignore */
  }
  try {
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch (_) {
    /* ignore */
  }
}

/** Hard navigation that bypasses bfcache and forces a fresh index.html. */
export async function hardReloadApp() {
  await clearStaleAppCaches();
  try {
    sessionStorage.removeItem('kliq365-chunk-reload');
  } catch (_) {
    /* ignore */
  }
  const url = new URL(window.location.href);
  url.searchParams.set('_kliq_reload', String(Date.now()));
  window.location.replace(url.toString());
}
