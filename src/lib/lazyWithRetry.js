import { lazy } from 'react';
import { hardReloadApp } from '@/lib/clearStaleAppCaches';

const CHUNK_RELOAD_KEY = 'kliq365-chunk-reload';

function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk [\w-]+ failed/i.test(
    msg
  );
}

/**
 * Like React.lazy, but hard-reloads (clearing SW/caches) when a hashed chunk 404s after deploy.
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
            await hardReloadApp();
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
