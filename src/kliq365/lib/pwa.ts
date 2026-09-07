/**
 * PWA helpers. `registerServiceWorker()` registers the offline-fallback service
 * worker (see public/sw.js) after the page loads. Safe to call unconditionally:
 * it no-ops when service workers are unavailable and never blocks rendering.
 */
export function registerServiceWorker(): void {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  const register = () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* Offline support unavailable; the app still works online. */
    });
  };

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

/** True when the app is running as an installed (standalone) PWA. */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    // iOS Safari
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}
