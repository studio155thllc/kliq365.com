import { lazy } from 'react';

const CHUNK_RELOAD_KEY = 'kliq365-chunk-reload';

function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk [\w-]+ failed/i.test(
    msg
  );
}

/**
 * Like React.lazy, but one hard reload when a hashed chunk 404s after deploy
 * (stale tab still pointing at old /assets/* filenames).
 */
export function lazyWithRetry(factory) {
  return lazy(async () => {
    try {
      const mod = await factory();
      try {
        sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch (_) {
        /* ignore */
      }
      return mod;
    } catch (err) {
      if (typeof window !== 'undefined' && isChunkLoadError(err)) {
        try {
          if (!sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
            sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
            window.location.reload();
            // Keep Suspense pending until reload
            return new Promise(() => {});
          }
        } catch (_) {
          /* ignore storage */
        }
      }
      throw err;
    }
  });
}

export { isChunkLoadError, CHUNK_RELOAD_KEY };
