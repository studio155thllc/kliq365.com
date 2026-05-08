import { getApiBaseUrl } from '@/api/standaloneClient';

function authHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (typeof localStorage !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchIncomingCalls() {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/calls/incoming`, { headers: authHeaders() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function inviteCall({ calleeUsername, calleeUserId, channelName }) {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/calls/invite`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ calleeUsername, calleeUserId, channelName }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function acceptCall(callId) {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/calls/${encodeURIComponent(callId)}/accept`, {
    method: 'POST',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
}

export async function declineCall(callId) {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/calls/${encodeURIComponent(callId)}/decline`, {
    method: 'POST',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
}

export async function registerPushDevice(token, platform) {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/push/register`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ token, platform }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
}
