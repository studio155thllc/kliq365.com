/**
 * Same-origin relative return paths only — blocks open redirects.
 * Accepts paths like `/messages`, `/profile?tab=edit`, `/user/jane`.
 */

const AUTH_PATHS = new Set(['/login', '/register', '/forgot-password', '/reset-password']);

/**
 * @param {unknown} raw
 * @returns {string | null} Safe path+search+hash, or null if unsafe/empty
 */
export function getSafeReturnPath(raw) {
  if (raw == null) return null;
  let value = String(raw).trim();
  if (!value) return null;

  // Allow encoded values from query strings
  try {
    value = decodeURIComponent(value);
  } catch {
    return null;
  }

  // Reject absolute URLs, protocol-relative, and backslash tricks
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return null;
  if (value.startsWith('//') || value.includes('\\')) return null;
  if (!value.startsWith('/')) return null;

  // Normalize and strip dangerous characters
  const pathOnly = value.split(/[?#]/)[0] || '/';
  if (pathOnly.includes('//')) return null;

  const normalized = pathOnly.length > 1 && pathOnly.endsWith('/')
    ? pathOnly.slice(0, -1)
    : pathOnly;

  if (AUTH_PATHS.has(normalized)) return null;

  // Rebuild with original search/hash if present and still relative
  const qIndex = value.indexOf('?');
  const hIndex = value.indexOf('#');
  let suffix = '';
  if (qIndex >= 0) {
    const end = hIndex >= 0 && hIndex > qIndex ? hIndex : value.length;
    suffix += value.slice(qIndex, end);
  }
  if (hIndex >= 0) {
    suffix += value.slice(hIndex);
  }

  return `${normalized}${suffix}`;
}

/**
 * Read `next` or `returnUrl` from a URLSearchParams-like object.
 * @param {URLSearchParams | { get: (k: string) => string | null }} params
 * @returns {string | null}
 */
export function getSafeReturnPathFromSearch(params) {
  if (!params || typeof params.get !== 'function') return null;
  return getSafeReturnPath(params.get('next') || params.get('returnUrl'));
}

/**
 * Build `/login?next=...` (or register) preserving intent after auth.
 * @param {string} [returnPath]
 * @param {'login' | 'register'} [page]
 * @returns {string}
 */
export function authPathWithNext(returnPath, page = 'login') {
  const base = page === 'register' ? '/register' : '/login';
  const safe = getSafeReturnPath(returnPath);
  if (!safe || safe === '/') return base;
  return `${base}?next=${encodeURIComponent(safe)}`;
}
