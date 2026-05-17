/**
 * In-memory call invites + device tokens for push (FCM).
 * Single-instance friendly; multi-instance needs Redis + shared FCM.
 */

const crypto = require('crypto');

const RINGING_TTL_MS = 90 * 1000;

/** @type {Map<string, object>} */
const callsById = new Map();
/** @type {Map<string, Set<string>>} calleeUserId -> callIds */
const incomingByCallee = new Map();
/** @type {Map<string, Array<{ token: string, platform: string, updatedAt: number }>>} */
const pushTokensByUser = new Map();

function pruneExpired() {
  const now = Date.now();
  for (const [id, c] of callsById) {
    if (c.status !== 'ringing') continue;
    if (now - c.createdAt > RINGING_TTL_MS) {
      c.status = 'expired';
      const set = incomingByCallee.get(c.calleeId);
      if (set) set.delete(id);
    }
  }
}

function buildDeterministicCallChannel(callerId, calleeKey) {
  const a = String(callerId || 'u')
    .replace(/\W/g, '')
    .slice(0, 16);
  const b = String(calleeKey || 'room')
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 32);
  return `kliq-${a}-${b}`.slice(0, 64);
}

function createInvite({ callerId, callerName, calleeId, channelName: preferredChannel }) {
  pruneExpired();
  const callId = crypto.randomUUID();
  const channelName =
    preferredChannel && String(preferredChannel).trim().slice(0, 128)
      ? String(preferredChannel).trim().slice(0, 128)
      : `call-${callId.slice(0, 8)}`;
  const row = {
    callId,
    callerId,
    calleeId,
    channelName,
    status: 'ringing',
    createdAt: Date.now(),
    callerName: callerName || 'Someone',
  };
  callsById.set(callId, row);
  if (!incomingByCallee.has(calleeId)) incomingByCallee.set(calleeId, new Set());
  incomingByCallee.get(calleeId).add(callId);
  return row;
}

function getIncomingForCallee(calleeId) {
  pruneExpired();
  const ids = incomingByCallee.get(calleeId);
  if (!ids || ids.size === 0) return [];
  const list = [];
  for (const id of [...ids]) {
    const c = callsById.get(id);
    if (!c || c.status !== 'ringing') {
      ids.delete(id);
      continue;
    }
    if (Date.now() - c.createdAt > RINGING_TTL_MS) {
      c.status = 'expired';
      ids.delete(id);
      continue;
    }
    list.push({
      callId: c.callId,
      channelName: c.channelName,
      callerId: c.callerId,
      callerName: c.callerName,
    });
  }
  list.sort((a, b) => {
    const ca = callsById.get(a.callId);
    const cb = callsById.get(b.callId);
    return (ca?.createdAt || 0) - (cb?.createdAt || 0);
  });
  return list;
}

function getCall(callId) {
  return callsById.get(callId) || null;
}

function acceptInvite(callId, userId) {
  const c = callsById.get(callId);
  if (!c || c.status !== 'ringing') return { ok: false, error: 'not_found' };
  if (c.calleeId !== userId) return { ok: false, error: 'forbidden' };
  c.status = 'accepted';
  c.acceptedAt = Date.now();
  const set = incomingByCallee.get(c.calleeId);
  if (set) set.delete(callId);
  return { ok: true, call: c };
}

function declineInvite(callId, userId) {
  const c = callsById.get(callId);
  if (!c || c.status !== 'ringing') return { ok: false, error: 'not_found' };
  if (c.calleeId !== userId) return { ok: false, error: 'forbidden' };
  c.status = 'declined';
  const set = incomingByCallee.get(c.calleeId);
  if (set) set.delete(callId);
  return { ok: true };
}

function endInvite(callId, userId) {
  const c = callsById.get(callId);
  if (!c) return { ok: false, error: 'not_found' };
  if (c.callerId !== userId && c.calleeId !== userId) return { ok: false, error: 'forbidden' };
  c.status = 'ended';
  const set = incomingByCallee.get(c.calleeId);
  if (set) set.delete(callId);
  return { ok: true };
}

function registerPushToken(userId, token, platform) {
  if (!userId || !token || typeof token !== 'string') return { ok: false };
  const t = token.trim();
  if (t.length < 10 || t.length > 4096) return { ok: false };
  const plat = ['ios', 'android', 'web'].includes(platform) ? platform : 'unknown';
  const list = pushTokensByUser.get(userId) || [];
  const next = list.filter((x) => x.token !== t);
  next.push({ token: t, platform: plat, updatedAt: Date.now() });
  const capped = next.slice(-10);
  pushTokensByUser.set(userId, capped);
  return { ok: true };
}

function removePushToken(userId, token) {
  const list = pushTokensByUser.get(userId);
  if (!list) return { ok: true };
  const t = String(token || '').trim();
  pushTokensByUser.set(
    userId,
    list.filter((x) => x.token !== t)
  );
  return { ok: true };
}

function getTokensForUser(userId) {
  return pushTokensByUser.get(userId) || [];
}

/**
 * FCM legacy HTTP API (server key). Set FCM_SERVER_KEY in env.
 * @returns {Promise<{ sent: number, skipped?: boolean }>}
 */
async function sendFcmToTokens(tokens, { title, body, data }) {
  const key = process.env.FCM_SERVER_KEY;
  if (!key || !tokens.length) return { sent: 0, skipped: !key };

  let sent = 0;
  for (const to of tokens) {
    try {
      const payload = {
        to,
        priority: 'high',
        content_available: true,
        data: Object.fromEntries(
          Object.entries(data || {}).map(([k, v]) => [k, String(v ?? '')])
        ),
      };
      if (title) {
        payload.notification = { title, body: body || '' };
      }
      const res = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `key=${key}`,
        },
        body: JSON.stringify(payload),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && Number(j.success) >= 1) sent++;
      else if (res.ok && j.message_id) sent++;
    } catch (e) {
      console.warn('FCM send failed:', e.message);
    }
  }
  return { sent };
}

async function notifyIncomingCall(calleeUserId, { callerName, channelName, callId }) {
  const tokens = getTokensForUser(calleeUserId).map((x) => x.token);
  const path = `/call/${encodeURIComponent(channelName)}`;
  return sendFcmToTokens(tokens, {
    title: 'Incoming call',
    body: `${callerName} is calling you`,
    data: {
      type: 'incoming_call',
      callId,
      channelName,
      path,
    },
  });
}

module.exports = {
  buildDeterministicCallChannel,
  createInvite,
  getIncomingForCallee,
  getCall,
  acceptInvite,
  declineInvite,
  endInvite,
  registerPushToken,
  removePushToken,
  notifyIncomingCall,
};
