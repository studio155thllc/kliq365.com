/**
 * Durable direct messages — Mongo when connected, in-memory fallback for local/dev.
 * Pair key is sorted usernames so both participants share one conversation.
 */
const crypto = require('crypto');
const mongo = require('../db/mongo');

/** @type {Array<object>} */
const memoryMessages = [];

function pairKey(usernameA, usernameB) {
  const a = String(usernameA || '').trim().toLowerCase();
  const b = String(usernameB || '').trim().toLowerCase();
  return [a, b].sort().join(':');
}

function publicMessage(doc, currentUserId) {
  if (!doc) return null;
  return {
    id: doc.id,
    text: doc.text,
    created_at: doc.created_at,
    read_at: doc.read_at || null,
    fromSelf: doc.sender_id === currentUserId,
    sender_id: doc.sender_id,
    sender_username: doc.sender_username,
    recipient_id: doc.recipient_id,
    recipient_username: doc.recipient_username,
  };
}

async function insertMessage(doc) {
  const col = await mongo.getCollection('messages');
  if (col) {
    await col.insertOne({ ...doc });
    return doc;
  }
  memoryMessages.unshift(doc);
  return doc;
}

/**
 * @param {{
 *   sender: { id: string, username: string },
 *   recipient: { id: string, username: string },
 *   text: string,
 * }} args
 */
async function sendDirectMessage({ sender, recipient, text }) {
  const body = String(text || '').trim();
  if (!body) {
    const err = new Error('Message text is required');
    err.status = 400;
    throw err;
  }
  if (body.length > 4000) {
    const err = new Error('Message is too long (max 4000 characters)');
    err.status = 400;
    throw err;
  }
  const senderUsername = String(sender.username || '').trim().toLowerCase();
  const recipientUsername = String(recipient.username || '').trim().toLowerCase();
  if (!senderUsername || !recipientUsername) {
    const err = new Error('Invalid sender or recipient');
    err.status = 400;
    throw err;
  }
  if (sender.id === recipient.id) {
    const err = new Error('Cannot message yourself');
    err.status = 400;
    throw err;
  }

  const now = new Date().toISOString();
  const doc = {
    id: crypto.randomUUID(),
    sender_id: sender.id,
    sender_username: senderUsername,
    recipient_id: recipient.id,
    recipient_username: recipientUsername,
    pair_key: pairKey(senderUsername, recipientUsername),
    text: body,
    created_at: now,
    read_at: null,
  };
  await insertMessage(doc);
  return publicMessage(doc, sender.id);
}

async function listThreadMessages(userId, peerUsername, { limit = 100 } = {}) {
  const peer = String(peerUsername || '').trim().toLowerCase();
  const lim = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const col = await mongo.getCollection('messages');
  let rows = [];
  if (col) {
    rows = await col
      .find({
        $or: [
          { sender_id: userId, recipient_username: peer },
          { recipient_id: userId, sender_username: peer },
        ],
      })
      .sort({ created_at: 1 })
      .limit(lim)
      .toArray();
  } else {
    rows = memoryMessages
      .filter(
        (m) =>
          (m.sender_id === userId && m.recipient_username === peer) ||
          (m.recipient_id === userId && m.sender_username === peer),
      )
      .slice()
      .reverse()
      .slice(-lim);
  }
  return rows.map((r) => publicMessage(r, userId));
}

async function markThreadRead(userId, peerUsername) {
  const peer = String(peerUsername || '').trim().toLowerCase();
  const now = new Date().toISOString();
  const col = await mongo.getCollection('messages');
  if (col) {
    const result = await col.updateMany(
      {
        recipient_id: userId,
        sender_username: peer,
        read_at: null,
      },
      { $set: { read_at: now } },
    );
    return { updated: result.modifiedCount || 0 };
  }
  let updated = 0;
  for (const m of memoryMessages) {
    if (m.recipient_id === userId && m.sender_username === peer && !m.read_at) {
      m.read_at = now;
      updated += 1;
    }
  }
  return { updated };
}

/**
 * Conversation list for inbox UI.
 * @param {string} userId
 * @param {string} myUsername
 * @param {(username: string) => Promise<object|null>} resolveUser
 */
async function listThreads(userId, myUsername, resolveUser) {
  const me = String(myUsername || '').trim().toLowerCase();
  const col = await mongo.getCollection('messages');
  let rows = [];
  if (col) {
    rows = await col
      .find({
        $or: [{ sender_id: userId }, { recipient_id: userId }],
      })
      .sort({ created_at: -1 })
      .limit(500)
      .toArray();
  } else {
    rows = memoryMessages.filter((m) => m.sender_id === userId || m.recipient_id === userId);
  }

  /** @type {Map<string, object>} */
  const byPeer = new Map();
  for (const m of rows) {
    const peerUsername =
      m.sender_id === userId ? m.recipient_username : m.sender_username;
    if (!peerUsername || peerUsername === me) continue;
    if (byPeer.has(peerUsername)) {
      const existing = byPeer.get(peerUsername);
      if (!m.read_at && m.recipient_id === userId) {
        existing.unread = (existing.unread || 0) + 1;
      }
      continue;
    }
    byPeer.set(peerUsername, {
      id: `thread-${peerUsername}`,
      username: peerUsername,
      lastMessage: m.text,
      time: m.created_at,
      unread: !m.read_at && m.recipient_id === userId ? 1 : 0,
      peer_id: m.sender_id === userId ? m.recipient_id : m.sender_id,
    });
  }

  const threads = [];
  for (const thread of byPeer.values()) {
    let user = null;
    try {
      user = await resolveUser(thread.username);
    } catch {
      user = null;
    }
    threads.push({
      ...thread,
      user: user?.name || user?.full_name || user?.username || thread.username,
      avatar: user?.avatar || '',
      online: false,
    });
  }

  threads.sort((a, b) => String(b.time).localeCompare(String(a.time)));
  return threads;
}

async function ensureMessageIndexes() {
  const col = await mongo.getCollection('messages');
  if (!col) return;
  await col.createIndex({ id: 1 }, { name: 'messages_id', unique: true, sparse: true });
  await col.createIndex(
    { pair_key: 1, created_at: -1 },
    { name: 'messages_pair_created' },
  );
  await col.createIndex(
    { recipient_id: 1, read_at: 1, created_at: -1 },
    { name: 'messages_inbox' },
  );
  await col.createIndex(
    { sender_id: 1, recipient_username: 1, created_at: -1 },
    { name: 'messages_outbox' },
  );
}

module.exports = {
  sendDirectMessage,
  listThreadMessages,
  listThreads,
  markThreadRead,
  ensureMessageIndexes,
  pairKey,
};
