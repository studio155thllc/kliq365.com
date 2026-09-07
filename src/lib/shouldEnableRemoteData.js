import { getAuthToken } from '@/lib/authToken';

const AUTH_ONLY_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/showcase',
]);

/**
 * Skip feed/users API on marketing + auth shells. Fetch after the user enters the app
 * (has-entered flag or JWT) so first paint is not competing with Railway proxy calls.
 */
export function shouldEnableRemoteData(pathname = '/') {
  if (typeof window === 'undefined') return false;

  let path = pathname || '/';
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);

  if (AUTH_ONLY_PATHS.has(path)) return false;

  try {
    if (getAuthToken()) return true;
    if (localStorage.getItem('kliq365-has-entered') !== 'true') return false;
  } catch {
    return false;
  }

  return true;
}
