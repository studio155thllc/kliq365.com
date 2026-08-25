/**
 * Socket.IO client singleton for KLIQ365.
 * Reuses the same auth token as REST calls (see src/lib/authToken.js) and the same
 * API origin resolution as the REST clients (see src/api/postsApi.js getCanonicalOrigin).
 *
 * Import getSocket() wherever you need to listen for realtime events; it connects lazily
 * on first call and reuses the same connection everywhere (don't call `io()` directly elsewhere).
 */

import { io } from 'socket.io-client';
import { getAuthToken } from '@/lib/authToken';
import { getCanonicalOrigin } from '@/api/postsApi';

let socket = null;

/** Resolve the backend origin the same way the REST clients do (handles www → non-www, custom API base). */
function resolveSocketOrigin() {
  if (typeof window === 'undefined') return '';
  const explicit = import.meta?.env?.VITE_API_URL || import.meta?.env?.VITE_APP_URL;
  if (explicit) return explicit.replace(/\/api\/?$/, '');
  return getCanonicalOrigin();
}

/**
 * Get (or lazily create) the shared socket connection.
 * Returns null during SSR or if there's no auth token yet (caller should retry after login).
 */
export function getSocket() {
  if (typeof window === 'undefined') return null;

  const token = getAuthToken();
  if (!token) return null;

  if (socket && socket.connected) return socket;

  if (!socket) {
    socket = io(resolveSocketOrigin(), {
      auth: { token },
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      transports: ['websocket', 'polling'],
    });
  } else {
    // Token may have changed (fresh login) — refresh before reconnecting.
    socket.auth = { token };
  }

  if (!socket.connected) socket.connect();
  return socket;
}

/** Call on logout so the next getSocket() reconnects fresh with the new session's token. */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
