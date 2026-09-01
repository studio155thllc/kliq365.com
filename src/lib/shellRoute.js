/** Map URL path → DesktopApp / MobileApp active tab id. */
export function pathToShellTab(path) {
  const p = (path || '').replace(/^\//, '');
  const parts = p.split('/');
  if (parts[0] === 'page' && parts[1]) return parts[1].toLowerCase();
  const segment = parts[0] || 'home';
  if (segment === 'games') return 'gaming';
  return segment;
}

/** Product areas rendered inside the app shell (sidebar stays visible). */
export const SHELL_PRODUCT_TABS = new Set([
  'studio',
  'kliqtube',
  'collections',
  'dating',
  'radio',
  'kliq-pro',
  'gaming',
]);

/** All tabs handled by DesktopApp / MobileApp main content (not home fallback). */
export const SHELL_HANDLED_TABS = new Set([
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
  ...SHELL_PRODUCT_TABS,
]);
