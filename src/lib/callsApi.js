import { getApiBaseUrl } from '@/api/standaloneClient';
import { buildCallChannelName } from '@/lib/callChannels';

function authHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (typeof localStorage !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/** Map API / proxy errors to user-facing copy. */
export function formatCallApiError(data, status) {
  const raw = data?.message || data?.error || data?.detail;
  const msg = typeof raw === 'string' ? raw : '';
  if (/application not found/i.test(msg)) {
    return 'Call service is unavailable right now. Sign in on kliq365.com and try again in a moment.';
  }
  if (status === 401 || /no token/i.test(msg)) {
    return 'Please sign in to start a call.';
  }
  if (status === 503 || /not configured|unavailable/i.test(msg)) {
    return 'Call service is temporarily unavailable. Try again shortly.';
  }
  if (status === 404 && /callee not found/i.test(msg)) {
    return 'No registered account with that username — you can still open a room they can join with the same link.';
  }
  if (msg) return msg;
  if (status) return `Could not start call (HTTP ${status}).`;
  return 'Could not start call';
}

export async function fetchIncomingCalls() {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/calls/incoming`, { headers: authHeaders() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(formatCallApiError(data, res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Start a call: API invite when callee exists on server; otherwise deterministic room channel.
 */
export async function inviteCall({ calleeUsername, calleeUserId, channelName, callerId }) {
  const token =
    typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const un = String(calleeUsername || '')
    .trim()
    .replace(/^@/, '');

  if (!token) {
    if (!un) throw new Error('Enter a username.');
    const ch = channelName || buildCallChannelName(callerId || 'guest', un);
    return { channelName: ch, callId: null, inviteOnly: true };
  }

  const base = getApiBaseUrl();
  const res = await fetch(`${base}/calls/invite`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ calleeUsername: un, calleeUserId, channelName }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 404 && un) {
      return {
        channelName: channelName || buildCallChannelName(callerId, un),
        callId: null,
        inviteOnly: true,
      };
    }
    const err = new Error(formatCallApiError(data, res.status));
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
  if (!res.ok) throw new Error(formatCallApiError(data, res.status));
  return data;
}

export async function declineCall(callId) {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/calls/${encodeURIComponent(callId)}/decline`, {
    method: 'POST',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(formatCallApiError(data, res.status));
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
  if (!res.ok) throw new Error(formatCallApiError(data, res.status));
  return data;
}
