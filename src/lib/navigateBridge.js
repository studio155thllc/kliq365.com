/** Bridges Capacitor push callbacks → react-router without importing Router in native-only modules. */

let navigateFn = null;

export function setAppNavigate(fn) {
  navigateFn = typeof fn === 'function' ? fn : null;
}

/** Prefer SPA navigate; fallback for cold handlers outside Router lifecycle. */
export function navigateInApp(to) {
  const path = typeof to === 'string' ? to : '';
  if (!path.startsWith('/')) return;
  if (navigateFn) navigateFn(path);
  else if (typeof window !== 'undefined') window.location.assign(path);
}
