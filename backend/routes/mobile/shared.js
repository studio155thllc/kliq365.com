'use strict';

/**
 * Shared helpers for the mobile route modules: a MongoDB-or-in-memory
 * collection accessor and the serializers that shape responses to the mobile
 * API spec.
 */
const crypto = require('crypto');

const nowIso = () => new Date().toISOString();
const genId = (p) => `${p}_${Date.now().toString(36)}${crypto.randomBytes(4).toString('hex')}`;

/** Minimal in-memory collection with the subset of the Mongo API used here. */
class MemColl {
  constructor(arr) { this.arr = arr; }
  _m(d, q) { return Object.entries(q).every(([k, v]) => d[k] === v); }
  find(q = {}) { const rows = this.arr.filter((d) => this._m(d, q)); return { toArray: () => Promise.resolve(rows.map((r) => ({ ...r }))) }; }
  findOne(q = {}) { const h = this.arr.find((d) => this._m(d, q)); return Promise.resolve(h ? { ...h } : null); }
  insertOne(doc) { this.arr.push(doc); return Promise.resolve({ insertedId: doc.id }); }
  updateOne(q, u) { const t = this.arr.find((d) => this._m(d, q)); if (t && u.$set) Object.assign(t, u.$set); return Promise.resolve({ matchedCount: t ? 1 : 0 }); }
  deleteOne(q) { const i = this.arr.findIndex((d) => this._m(d, q)); if (i !== -1) this.arr.splice(i, 1); return Promise.resolve({ deletedCount: i !== -1 ? 1 : 0 }); }
  deleteMany(q) { const b = this.arr.length; for (let i = this.arr.length - 1; i >= 0; i -= 1) if (this._m(this.arr[i], q)) this.arr.splice(i, 1); return Promise.resolve({ deletedCount: b - this.arr.length }); }
}

/** Build a collection accessor bound to the shared mongo client + in-memory db. */
function createStore({ mongo, db }) {
  return async function coll(name) {
    const real = await mongo.getCollection(name);
    if (real) return real;
    if (!Array.isArray(db[name])) db[name] = [];
    return new MemColl(db[name]);
  };
}

/** Mobile user shape: { id, username, displayName, avatar, verified }. */
const mUser = (u) =>
  u && {
    id: String(u.id),
    username: u.username || '',
    displayName: u.name || u.full_name || u.username || '',
    avatar: u.avatar || u.avatarUrl || null,
    verified: !!u.verified,
  };

/** Normalize post media into [{ type, url, thumbnail_url }]. */
const mediaOut = (p) => {
  if (Array.isArray(p.media) && p.media.length) {
    return p.media.map((m) => {
      if (typeof m === 'string') return { type: p.mediaType || 'image', url: m, thumbnail_url: null };
      return {
        type: m.type || m.mediaType || p.mediaType || 'image',
        url: m.url || m.src || m.uri || p.mediaUrl || null,
        thumbnail_url: m.thumbnail_url || m.poster || m.posterUrl || null,
      };
    });
  }
  if (p.mediaUrl) return [{ type: p.mediaType || 'image', url: p.mediaUrl, thumbnail_url: p.posterUrl || null }];
  return [];
};

/** Mobile post shape matching the spec. */
const mobilePost = (p) => ({
  id: String(p.id),
  title: p.title || '',
  content: p.text != null ? p.text : p.content || '',
  author: {
    username: p.author?.username || p.author_username || '',
    avatar: p.author?.avatarUrl || p.author?.avatar || p.author_avatar || null,
  },
  likes_count: Number(p.likesCount || 0),
  comments_count: Number(p.commentsCount || 0),
  media: mediaOut(p),
  created_at: p.createdAt || p.created_at || nowIso(),
});

/** Mobile comment shape. */
const mobileComment = (c) => ({
  id: String(c.id),
  post_id: String(c.postId || c.post_id || ''),
  text: c.text != null ? c.text : c.content || '',
  author: {
    username: c.author?.username || c.author_username || '',
    avatar: c.author?.avatarUrl || c.author?.avatar || c.author_avatar || null,
  },
  likes_count: Number(c.likesCount || 0),
  created_at: c.createdAt || c.created_at || nowIso(),
});

/**
 * Upsert a mobile device record (registration + push tokens). Shared by the
 * auth (login) and device/notifications routes.
 */
async function upsertDevice(coll, userId, body = {}, headers = {}) {
  const devices = await coll('mobileDevices');
  const deviceId = String(body.device_id || headers['x-device-id'] || '').trim();
  if (!deviceId) return null;
  const doc = {
    device_id: deviceId,
    user_id: String(userId),
    platform: body.platform || headers['x-platform'] || null,
    os_version: body.os_version || null,
    app_version: body.app_version || headers['x-app-version'] || null,
    fcm_token: body.fcm_token || null,
    apns_token: body.apns_token || null,
    registered_at: nowIso(),
  };
  const existing = await devices.findOne({ device_id: deviceId });
  if (existing) await devices.updateOne({ device_id: deviceId }, { $set: doc });
  else await devices.insertOne({ id: genId('dev'), ...doc });
  return doc;
}

module.exports = { nowIso, genId, MemColl, createStore, mUser, mediaOut, mobilePost, mobileComment, upsertDevice };
