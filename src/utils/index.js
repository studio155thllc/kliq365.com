/** Legal/special routes that map to actual paths (App.jsx legalPaths) */
const SPECIAL_ROUTES = {
  privacy: '/privacy',
  terms: '/terms',
  help: '/help',
  helpcenter: '/help',
  community: '/community',
  communitystandards: '/community',
  careers: '/careers',
  showcase: '/showcase',
  live: '/live',
  profile: '/profile',
  adminpanel: '/admin/export',
};

/**
 * Log an error (e.g. for error boundaries or catch blocks).
 * @param {string} message - Optional message
 * @param {Error|unknown} error - Error or value to log
 */
export function logError(message, error) {
  if (typeof console !== 'undefined' && console.error) {
    console.error(message, error);
  }
}

/**
 * Build path for a page name. Use with React Router or hash routing.
 * @param {string} pageName - e.g. 'Home', 'Showcase', 'Profile', 'Privacy'
 * @returns {string} - Path like /page/Home or /privacy for legal pages
 */
export function createPageUrl(pageName) {
  if (!pageName) return '/';
  const s = String(pageName).trim();
  if (s.startsWith('/')) return s; // Already a path
  const key = s.toLowerCase().replace(/\s+/g, '');
  if (SPECIAL_ROUTES[key]) return SPECIAL_ROUTES[key];
  return `/page/${encodeURIComponent(pageName)}`;
}

export { uploadFile } from './upload.js';
