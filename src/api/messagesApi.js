/**
 * Direct messages API (Mongo-backed on the server).
 */
import { getApiBaseUrl } from '@/api/standaloneClient';
import { getAuthToken } from '@/lib/authToken';

function authHeaders(extra = {}) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function apiRoot() {
  return getApiBaseUrl() || '/api';
}

async function parse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

/** @returns {Promise<{ threads: Array<object> }>} */
export async function fetchMessageThreads() {
  const res = await fetch(`${apiRoot()}/messages/threads`, { headers: authHeaders() });
  return parse(res);
}

/** @returns {Promise<{ messages: Array<object>, peer: object }>} */
export async function fetchThreadWith(username) {
  const un = encodeURIComponent(String(username || '').trim().replace(/^@/, ''));
  const res = await fetch(`${apiRoot()}/messages/with/${un}`, { headers: authHeaders() });
  return parse(res);
}

/** @returns {Promise<{ message: object }>} */
export async function sendDirectMessage(toUsername, text) {
  const res = await fetch(`${apiRoot()}/messages`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ toUsername, text }),
  });
  return parse(res);
}

/** @returns {Promise<{ ok: boolean }>} */
export async function markThreadRead(username) {
  const un = encodeURIComponent(String(username || '').trim().replace(/^@/, ''));
  const res = await fetch(`${apiRoot()}/messages/with/${un}/read`, {
    method: 'POST',
    headers: authHeaders(),
    body: '{}',
  });
  return parse(res);
}

export function formatMessageTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const now = Date.now();
    const diff = now - d.getTime();
    if (diff < 60_000) return 'Just now';
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
    if (diff < 86_400_000) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}
