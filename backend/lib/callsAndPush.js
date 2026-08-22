/**
 * Call invites + device tokens.
 * Uses Redis when REDIS_URL is connected (multi-instance safe); falls back to in-memory Maps.
 */
const crypto = require('crypto');
const { getRedis } = require('./redis');

const RINGING_TTL_MS = 90 * 1000;
const RINGING_TTL_SEC = Math.ceil(RINGING_TTL_MS / 1000);

/** @type {Map<string, object>} */
const callsById = new Map();
/** @type {Map<string, Set<string>>} */
const incomingByCallee = new Map();
/** @type {Map<string, Array<{ token: string, platform: string, updatedAt: number }>>} */
const pushTokensByUser = new Map();

function callKey(id) {
  return `kliq365:call:${id}`;
}
function incomingKey(calleeId) {
  return `kliq365:incoming:${calleeId}`;
}
function pushKey(userId) {
  return `kliq365:push:${userId}`;
}

function pruneExpiredMemory() {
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

async function createInvite({ callerId, callerName, calleeId, channelName: preferredChannel }) {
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

  const r = getRedis();
  if (r) {
    await r.setEx(callKey(callId), RINGING_TTL_SEC, JSON.stringify(row));
    await r.sAdd(incomingKey(calleeId), callId);
    await r.expire(incomingKey(calleeId), RINGING_TTL_SEC);
    return row;
  }

  pruneExpiredMemory();
  callsById.set(callId, row);
  if (!incomingByCallee.has(calleeId)) incomingByCallee.set(calleeId, new Set());
  incomingByCallee.get(calleeId).add(callId);
  return row;
}

async function getCall(callId) {
  const r = getRedis();
  if (r) {
    const raw = await r.get(callKey(callId));
    return raw ? JSON.parse(raw) : null;
  }
  return callsById.get(callId) || null;
}

async function getIncomingForCallee(calleeId) {
  const r = getRedis();
  if (r) {
    const ids = await r.sMembers(incomingKey(calleeId));
    const list = [];
    for (const id of ids) {
      const c = await getCall(id);
      if (!c || c.status !== 'ringing') {
        await r.sRem(incomingKey(calleeId), id);
        continue;
      }
      if (Date.now() - c.createdAt > RINGING_TTL_MS) {
        c.status = 'expired';
        await r.setEx(callKey(id), 30, JSON.stringify(c));
        await r.sRem(incomingKey(calleeId), id);
        continue;
      }
      list.push({
        callId: c.callId,
        channelName: c.channelName,
        callerId: c.callerId,
        callerName: c.callerName,
      });
    }
    list.sort((a, b) => String(a.callId).localeCompare(String(b.callId)));
    return list;
  }

  pruneExpiredMemory();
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

async function acceptInvite(callId, userId) {
  const c = await getCall(callId);
  if (!c || c.status !== 'ringing') return { ok: false, error: 'not_found' };
  if (c.calleeId !== userId) return { ok: false, error: 'forbidden' };
  c.status = 'accepted';
  c.acceptedAt = Date.now();
  const r = getRedis();
  if (r) {
    await r.setEx(callKey(callId), RINGING_TTL_SEC, JSON.stringify(c));
    await r.sRem(incomingKey(c.calleeId), callId);
  } else {
    callsById.set(callId, c);
    const set = incomingByCallee.get(c.calleeId);
    if (set) set.delete(callId);
  }
  return { ok: true, call: c };
}

async function declineInvite(callId, userId) {
  const c = await getCall(callId);
  if (!c || c.status !== 'ringing') return { ok: false, error: 'not_found' };
  if (c.calleeId !== userId) return { ok: false, error: 'forbidden' };
  c.status = 'declined';
  const r = getRedis();
  if (r) {
    await r.setEx(callKey(callId), 60, JSON.stringify(c));
    await r.sRem(incomingKey(c.calleeId), callId);
  } else {
    callsById.set(callId, c);
    const set = incomingByCallee.get(c.calleeId);
    if (set) set.delete(callId);
  }
  return { ok: true };
}

async function endInvite(callId, userId) {
  const c = await getCall(callId);
  if (!c) return { ok: false, error: 'not_found' };
  if (c.callerId !== userId && c.calleeId !== userId) return { ok: false, error: 'forbidden' };
  c.status = 'ended';
  const r = getRedis();
  if (r) {
    await r.setEx(callKey(callId), 60, JSON.stringify(c));
    await r.sRem(incomingKey(c.calleeId), callId);
  } else {
    callsById.set(callId, c);
    const set = incomingByCallee.get(c.calleeId);
    if (set) set.delete(callId);
  }
  return { ok: true };
}

async function registerPushToken(userId, token, platform) {
  if (!userId || !token || typeof token !== 'string') return { ok: false };
  const t = token.trim();
  if (t.length < 10 || t.length > 4096) return { ok: false };
  const plat = ['ios', 'android', 'web'].includes(platform) ? platform : 'unknown';
  const entry = { token: t, platform: plat, updatedAt: Date.now() };

  const r = getRedis();
  if (r) {
    let list = [];
    try {
      const raw = await r.get(pushKey(userId));
      if (raw) list = JSON.parse(raw);
    } catch {
      list = [];
    }
    const next = list.filter((x) => x.token !== t);
    next.push(entry);
    await r.set(pushKey(userId), JSON.stringify(next.slice(-10)));
    return { ok: true };
  }

  const list = pushTokensByUser.get(userId) || [];
  const next = list.filter((x) => x.token !== t);
  next.push(entry);
  pushTokensByUser.set(userId, next.slice(-10));
  return { ok: true };
}

async function removePushToken(userId, token) {
  const t = String(token || '').trim();
  const r = getRedis();
  if (r) {
    let list = [];
    try {
      const raw = await r.get(pushKey(userId));
      if (raw) list = JSON.parse(raw);
    } catch {
      list = [];
    }
    await r.set(
      pushKey(userId),
      JSON.stringify(list.filter((x) => x.token !== t))
    );
    return { ok: true };
  }
  const list = pushTokensByUser.get(userId);
  if (!list) return { ok: true };
  pushTokensByUser.set(
    userId,
    list.filter((x) => x.token !== t)
  );
  return { ok: true };
}

async function getTokensForUser(userId) {
  const r = getRedis();
  if (r) {
    try {
      const raw = await r.get(pushKey(userId));
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
  return pushTokensByUser.get(userId) || [];
}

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
  const tokens = (await getTokensForUser(calleeUserId)).map((x) => x.token);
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
