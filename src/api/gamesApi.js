import { getAuthToken } from '@/lib/authToken';
import { getApiBaseUrl } from '@/api/standaloneClient';

async function gamesRequest(method, path, body) {
  const base = getApiBaseUrl() || (typeof window !== 'undefined' ? `${window.location.origin}/api` : '/api');
  const url = `${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
}

export const gamesApi = {
  catalog: () => gamesRequest('GET', '/games/catalog'),
  dailyPuzzle: () => gamesRequest('GET', '/games/daily/puzzle'),
  listSessions: (gameSlug) => gamesRequest('GET', `/games/sessions?gameSlug=${encodeURIComponent(gameSlug)}`),
  getSession: (id) => gamesRequest('GET', `/games/sessions/${id}`),
  getSessionByInvite: (code) => gamesRequest('GET', `/games/sessions/invite/${encodeURIComponent(code)}`),
  createSession: (gameSlug, config) => gamesRequest('POST', '/games/sessions', { gameSlug, config }),
  joinSession: (id, inviteCode) => gamesRequest('POST', `/games/sessions/${id}/join`, { inviteCode }),
  updateSession: (id, patch) => gamesRequest('PATCH', `/games/sessions/${id}`, patch),
  action: (id, action, payload) => gamesRequest('POST', `/games/sessions/${id}/action`, { action, payload }),
};

export default gamesApi;
