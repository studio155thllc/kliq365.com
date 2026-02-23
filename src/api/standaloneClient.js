/**
 * Standalone API client - replaces Base44.
 * Talks to backend/server.js (Express) or any REST API.
 * 
 * Usage: import { base44 } from '@/api/base44Client';
 * (base44Client.js re-exports this for compatibility)
 */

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

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

function getHeaders(includeAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (includeAuth && token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function request(method, path, body) {
  const url = `${API_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : '/' + path}`;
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

// Entity proxy: base44.entities.Post.create({...}) -> POST /api/post
function entityProxy(name) {
  const singular = name.toLowerCase();
  const path = singular === 'user' ? 'user' : singular;
  return {
    create: (data) => request('POST', `/api/${path}`, data),
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request('GET', `/api/${path}${qs ? '?' + qs : ''}`);
    },
    get: (id) => request('GET', `/api/${path}/${id}`),
    update: (id, data) => request('PUT', `/api/${path}/${id}`, data),
    delete: (id) => request('DELETE', `/api/${path}/${id}`),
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

// Functions: base44.functions.invoke('exportUsers') -> GET /api/base44/users
const FUNCTION_ROUTES = {
  exportUsers: { method: 'GET', path: '/base44/users' },
};
async function invokeFunction(name) {
  const route = FUNCTION_ROUTES[name];
  if (!route) throw new Error(`Unknown function: ${name}`);
  const base = typeof window !== 'undefined' ? getCanonicalOrigin() : '';
  const url = `${base}/api${route.path}`;
  const res = await fetch(url, { method: route.method, headers: getHeaders() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `Function ${name} failed: ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return { data };
}

// Upload: base44.integrations.Core.UploadFile({ file })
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

const base44 = {
  auth: {
    me: () => request('GET', '/auth/me'),
    register: (data) => request('POST', '/auth/register', data),
    login: (data) => request('POST', '/auth/login', data),
    getToken,
    setToken: (token) => {
      if (typeof window !== 'undefined') localStorage.setItem('auth_token', token);
    },
    logout: () => {
      if (typeof window !== 'undefined') localStorage.removeItem('auth_token');
    }
  },
  entities,
  functions: {
    invoke: (name) => invokeFunction(name),
  },
  integrations: {
    Core: {
      UploadFile: uploadFile
    }
  }
};

export { base44 };
export default base44;
