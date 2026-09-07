/**
 * Auth token storage with optional "remember me".
 * Remembered sessions use localStorage; session-only uses sessionStorage (cleared when the tab/browser closes).
 * Passwords are never stored by the app — the browser password manager may save them via autocomplete.
 */
export const AUTH_TOKEN_KEY = 'auth_token';
export const REMEMBER_LOGIN_KEY = 'kliq365-remember-login';
export const REMEMBER_EMAIL_KEY = 'kliq365-remember-email';

export function getAuthToken() {
  if (typeof window === 'undefined') return null;
  try {
    return (
      sessionStorage.getItem(AUTH_TOKEN_KEY) ||
      localStorage.getItem(AUTH_TOKEN_KEY) ||
      null
    );
  } catch {
    return null;
  }
}

/**
 * @param {string} token
 * @param {{ remember?: boolean }} [opts] — default true (stay signed in on this device)
 */
export function setAuthToken(token, opts = {}) {
  if (typeof window === 'undefined' || !token) return;
  const remember = opts.remember !== false;
  try {
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    if (remember) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
      localStorage.setItem(REMEMBER_LOGIN_KEY, '1');
    } else {
      sessionStorage.setItem(AUTH_TOKEN_KEY, token);
      localStorage.setItem(REMEMBER_LOGIN_KEY, '0');
    }
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearAuthToken() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/** Default true so existing users keep current behavior until they opt out. */
export function getRememberLoginPreference() {
  if (typeof window === 'undefined') return true;
  try {
    const v = localStorage.getItem(REMEMBER_LOGIN_KEY);
    if (v === null) return true;
    return v === '1' || v === 'true';
  } catch {
    return true;
  }
}

export function setRememberLoginPreference(remember) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(REMEMBER_LOGIN_KEY, remember ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export function getRememberedEmail() {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function setRememberedEmail(email) {
  if (typeof window === 'undefined') return;
  try {
    const v = String(email || '').trim().toLowerCase();
    if (v) localStorage.setItem(REMEMBER_EMAIL_KEY, v);
    else localStorage.removeItem(REMEMBER_EMAIL_KEY);
  } catch {
    /* ignore */
  }
}

export function clearRememberedEmail() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(REMEMBER_EMAIL_KEY);
  } catch {
    /* ignore */
  }
}
