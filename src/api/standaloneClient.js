import { getAuthToken, setAuthToken, clearAuthToken } from '@/lib/authToken';

// Always use the canonical non-www origin to avoid CORS issues
// when the browser lands on www.kliq365.com before the redirect fires.
function getCanonicalOrigin() {
  if (typeof window === 'undefined') return '';
  const { protocol, hostname, port } = window.location;
  const canonical = hostname.replace(/^www\./, '');
  return `${protocol}//${canonical}${port ? `:${port}` : ''}`;
}

const API_URL = import.meta.env?.VITE_API_URL ||
  `${getCanonicalOrigin()}/api`;

/** Same base as `API_URL` — use for raw `fetch` when you must bypass `request()`. */
export function getApiBaseUrl() {
  const explicit = import.meta.env?.VITE_API_URL;
  if (explicit && String(explicit).trim()) {
    return String(explicit).trim().replace(/\/$/, '');
  }
  if (typeof window === 'undefined') return '';
  return `${getCanonicalOrigin()}/api`;
}

function getToken() {
  return getAuthToken();
}

function getHeaders(includeAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (includeAuth && token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function request(method, path, body) {
  const base = API_URL.replace(/\/$/, '');
  const pathStr = path.startsWith('/') ? path.slice(1) : path;
  const url = `${base}/${pathStr}`.replace(/([^:]\/)\/+/g, '$1');
  const opts = { method, headers: getHeaders() };
  if (body && method !== 'GET') opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

// Entity proxy: paths are relative to API_URL (already ends with /api) -> POST .../api/post
function entityProxy(name) {
  const singular = name.toLowerCase();
  const path = singular === 'user' ? 'user' : singular;
  return {
    create: (data) => request('POST', `/${path}`, data),
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request('GET', `/${path}${qs ? '?' + qs : ''}`);
    },
    get: (id) => request('GET', `/${path}/${id}`),
    update: (id, data) => request('PUT', `/${path}/${id}`, data),
    delete: (id) => request('DELETE', `/${path}/${id}`),
  };
}

// Build entities dynamically
const entities = new Proxy({}, {
  get(_, name) {
    if (name in _) return _[name];
    _[name] = entityProxy(name);
    return _[name];
  }
});

// Generic function invocation: POST /api/functions/invoke on the backend
async function invokeFunction(name, params = {}) {
  return request('POST', '/functions/invoke', { function: name, params });
}

// Upload helper used by profile/media flows
async function uploadFile({ file }) {
  const url = `${API_URL.replace(/\/api\/?$/, '')}/api/upload`;
  const formData = new FormData();
  formData.append('file', file);
  const token = getToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { method: 'POST', body: formData, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || `Upload failed: ${res.status}`);
  return { file_url: data.url || data.file_url || data.path };
}

const apiClient = {
  auth: {
    me: () => request('GET', '/auth/me'),
    updateMe: (updates) => request('PATCH', '/auth/me', updates),
    register: (data) => request('POST', '/auth/register', data),
    login: (data) => request('POST', '/auth/login', data),
    forgotPassword: (data) => request('POST', '/auth/forgot-password', data),
    resetPassword: (data) => request('POST', '/auth/reset-password', data),
    adminResetPassword: (data) => request('POST', '/admin/users/reset-password', data),
    getToken,
    /**
     * @param {string} token
     * @param {{ remember?: boolean }} [opts]
     */
    setToken: (token, opts) => {
      setAuthToken(token, opts);
    },
    logout: () => {
      clearAuthToken();
    },
  },
  /** Follow graph (requires auth). Synced with MongoDB `follows` when configured. */
  social: {
    getFollowing: () => request('GET', '/auth/following'),
    follow: (username) => request('POST', '/follow', { username }),
    unfollow: (username) => request('DELETE', '/follow', { username }),
    // Friend requests (mutual, approval-based).
    sendFriendRequest: (username) => request('POST', '/friends/request', { username }),
    getFriendRequests: () => request('GET', '/friends/requests'),
    respondFriendRequest: (id, accept) => request('POST', `/friends/requests/${id}/respond`, { accept }),
    getFriends: () => request('GET', '/friends'),
    friendStatus: (username) => request('GET', `/friends/status/${encodeURIComponent(username)}`),
    unfriend: (username) => request('DELETE', `/friends/${encodeURIComponent(username)}`),
  },
  entities,
  functions: {
    invoke: (name, params) => invokeFunction(name, params),
  },
  upload: {
    file: uploadFile,
  },
};

export { apiClient };
export default apiClient;
