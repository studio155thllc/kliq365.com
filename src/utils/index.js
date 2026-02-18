/**
 * Build path for a page name. Use with React Router or hash routing.
 * @param {string} pageName - e.g. 'Home', 'Showcase', 'Profile'
 * @returns {string} - Path like /page/Home
 */
export function createPageUrl(pageName) {
  if (!pageName) return '/';
  return `/page/${encodeURIComponent(pageName)}`;
}

export { uploadFile } from './upload.js';
