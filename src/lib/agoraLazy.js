/**
 * Agora RTC (~1.5MB): same pattern large apps use — not on the critical first paint path,
 * but prefetched after idle / when user nears live-call surfaces so join feels instant.
 * Single shared promise so prefetch + load never double-fetch.
 */
let sdkPromise = null;

function startSdkImport() {
  if (!sdkPromise) {
    sdkPromise = import('agora-rtc-sdk-ng').then((m) => m.default);
  }
  return sdkPromise;
}

/** Start downloading + parsing the SDK as soon as possible (deduped). Safe to call many times. */
export function prefetchAgoraRtc() {
  return startSdkImport();
}

/** Await the SDK (uses prefetch promise if already started). */
export async function loadAgoraRtc() {
  return startSdkImport();
}

/** Warm Agora after the browser is idle so calls/live feel “already loaded” like Instagram/Facebook web. */
export function scheduleAgoraWarmup(options = {}) {
  if (typeof window === 'undefined') return () => {};
  const timeoutMs = options.timeoutMs ?? 8000;

  try {
    const c = navigator.connection;
    if (c?.saveData) return () => {};
  } catch (_) {
    /* ignore */
  }

  const run = () => {
    prefetchAgoraRtc().catch(() => {});
  };

  const ric = window.requestIdleCallback;
  if (typeof ric === 'function') {
    const id = ric(run, { timeout: timeoutMs });
    return () => window.cancelIdleCallback?.(id);
  }
  const t = window.setTimeout(run, Math.min(timeoutMs, 3000));
  return () => window.clearTimeout(t);
}
