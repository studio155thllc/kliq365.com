'use strict';

/**
 * Mobile API surface (/api/mobile/*) for the iOS + Android apps.
 *
 * Implements the mobile spec: auth (access + refresh tokens), device
 * registration for push, app version checks, mobile-optimized feed/posts,
 * Typesense search, message threads, Agora call tokens, analytics + crash
 * reporting (GlitchTip), and app config. Reuses the existing backend helpers so
 * behavior matches the web API. Registered before the /api/:entity wildcard.
 */
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { RtcTokenBuilder, RtcRole } = require('agora-token');
const typesense = require('./typesense');

const ACCESS_TTL_SEC = 3600; // 1h access token
const REFRESH_TTL_DAYS = 60;

function registerMobileRoutes(app, deps) {
  const {
    mongo,
    db,
    JWT_SECRET,
    authMiddleware,
    authLimit,
    writeLimit,
    findUserDocByEmail,
    findUserDocById,
    findUserDocByUsername,
    loadFeedPage,
    enrichPosts,
    serializePost,
    invalidateFeedCache,
    messagesStore,
    callsAndPush,
    sentryCapture,
  } = deps;

  const nowIso = () => new Date().toISOString();
  const genId = (p) => `${p}_${Date.now().toString(36)}${crypto.randomBytes(4).toString('hex')}`;
  const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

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
  async function coll(name) {
    const real = await mongo.getCollection(name);
    if (real) return real;
    if (!Array.isArray(db[name])) db[name] = [];
    return new MemColl(db[name]);
  }

  const mUser = (u) =>
    u && {
      id: String(u.id),
      username: u.username || '',
      displayName: u.name || u.full_name || u.username || '',
      avatar: u.avatar || u.avatarUrl || null,
      verified: !!u.verified,
    };

  const issueAccess = (userId) => jwt.sign({ userId: String(userId) }, JWT_SECRET, { expiresIn: ACCESS_TTL_SEC });
  async function issueRefresh(userId, deviceId, platform) {
    const raw = crypto.randomBytes(48).toString('hex');
    const refresh = await coll('mobileRefreshTokens');
    await refresh.insertOne({
      id: genId('rt'),
      token_hash: sha256(raw),
      user_id: String(userId),
      device_id: deviceId || null,
      platform: platform || null,
      created_at: nowIso(),
      expires_at: new Date(Date.now() + REFRESH_TTL_DAYS * 86400000).toISOString(),
      revoked: false,
    });
    return raw;
  }

  async function upsertDevice(userId, body, headers) {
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

  /* ---------------------------- 1. Auth ---------------------------- */

  app.post('/api/mobile/auth/login', authLimit, async (req, res) => {
    try {
      const { email, password, device_id, platform } = req.body || {};
      const emailNorm = String(email || '').trim().toLowerCase();
      if (!emailNorm || !password) return res.status(400).json({ error: 'Email and password are required' });
      const user = await findUserDocByEmail(emailNorm);
      if (!user || !user.password || !(await bcrypt.compare(String(password), user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const token = issueAccess(user.id);
      const refresh_token = await issueRefresh(user.id, device_id, platform);
      if (device_id) await upsertDevice(user.id, req.body || {}, req.headers);
      res.json({ token, refresh_token, user: mUser(user), expires_in: ACCESS_TTL_SEC });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/mobile/auth/refresh', authLimit, async (req, res) => {
    try {
      const raw = String(req.body?.refresh_token || '');
      if (!raw) return res.status(400).json({ error: 'refresh_token required' });
      const refresh = await coll('mobileRefreshTokens');
      const row = await refresh.findOne({ token_hash: sha256(raw) });
      if (!row || row.revoked || new Date(row.expires_at).getTime() < Date.now()) {
        return res.status(401).json({ error: 'Invalid or expired refresh token' });
      }
      const token = issueAccess(row.user_id);
      res.json({ token, expires_in: ACCESS_TTL_SEC });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/mobile/auth/logout', authMiddleware, async (req, res) => {
    try {
      const deviceId = String(req.body?.device_id || req.headers['x-device-id'] || '');
      const refresh = await coll('mobileRefreshTokens');
      if (deviceId) await refresh.deleteMany({ user_id: String(req.user.id), device_id: deviceId });
      else await refresh.deleteMany({ user_id: String(req.user.id) });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /* ------------------------ 2. Device registration ------------------------ */

  app.post('/api/mobile/device/register', authMiddleware, async (req, res) => {
    try {
      const doc = await upsertDevice(req.user.id, req.body || {}, req.headers);
      if (!doc) return res.status(400).json({ error: 'device_id required' });
      res.json({ device_id: doc.device_id, registered_at: doc.registered_at });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/mobile/device/:device_id', authMiddleware, async (req, res) => {
    try {
      const devices = await coll('mobileDevices');
      await devices.deleteOne({ device_id: String(req.params.device_id), user_id: String(req.user.id) });
      const refresh = await coll('mobileRefreshTokens');
      await refresh.deleteMany({ user_id: String(req.user.id), device_id: String(req.params.device_id) });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /* ------------------------ 3. App version checks ------------------------ */

  const cmpVersion = (a, b) => {
    const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
  };
  const versionConfig = (platform) => {
    const p = platform === 'android' ? 'ANDROID' : 'IOS';
    return {
      latest: process.env[`MOBILE_${p}_LATEST`] || process.env.MOBILE_LATEST_VERSION || '1.0.0',
      min: process.env[`MOBILE_${p}_MIN`] || process.env.MOBILE_MIN_VERSION || '1.0.0',
      url:
        process.env[`MOBILE_${p}_URL`] ||
        (platform === 'android'
          ? 'https://play.google.com/store/apps/details?id=com.kliq365.app'
          : 'https://apps.apple.com/app/kliq365'),
      changelog: process.env.MOBILE_CHANGELOG || 'Improvements and bug fixes.',
    };
  };

  app.get('/api/mobile/app/version', (req, res) => {
    const platform = String(req.query.platform || req.headers['x-platform'] || 'ios');
    const current = String(req.query.current_version || req.headers['x-app-version'] || '0.0.0');
    const cfg = versionConfig(platform);
    res.json({
      latest_version: cfg.latest,
      update_required: cmpVersion(current, cfg.min) < 0,
      update_url: cfg.url,
      changelog: cfg.changelog,
    });
  });

  app.get('/api/mobile/app/update-required', (req, res) => {
    const platform = String(req.query.platform || req.headers['x-platform'] || 'ios');
    const current = String(req.query.current_version || req.headers['x-app-version'] || '0.0.0');
    const cfg = versionConfig(platform);
    const required = cmpVersion(current, cfg.min) < 0;
    res.json({ required, force_update: required });
  });

  /* ------------------------ 4. Feed & posts ------------------------ */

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
  const mobilePost = (p) => ({
    id: String(p.id),
    title: p.title || '',
    content: p.text != null ? p.text : p.content || '',
    author: { username: p.author?.username || p.author_username || '', avatar: p.author?.avatarUrl || p.author?.avatar || p.author_avatar || null },
    likes_count: Number(p.likesCount || 0),
    comments_count: Number(p.commentsCount || 0),
    media: mediaOut(p),
    created_at: p.createdAt || p.created_at || nowIso(),
  });

  app.get('/api/mobile/posts', authMiddleware, async (req, res) => {
    try {
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
      const cursor = req.query.cursor || null;
      const { posts, nextCursor } = await loadFeedPage(limit, cursor, req.user.id);
      res.json({ posts: posts.map(mobilePost), next_page_cursor: nextCursor || null });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/mobile/posts', authMiddleware, writeLimit, async (req, res) => {
    try {
      const { title = '', content = '', media = [] } = req.body || {};
      const text = String(content || '').trim();
      const normMedia = (Array.isArray(media) ? media : [])
        .map((m) => ({ type: m.type || 'image', url: m.url || m.data || m.uri || '' }))
        .filter((m) => m.url);
      const post = {
        id: crypto.randomUUID(),
        title: String(title || ''),
        content: text,
        media: normMedia,
        visibility: 'public',
        created_at: nowIso(),
        author_id: req.user.id,
        author_username: req.user.username || (req.user.email || '').split('@')[0] || 'user',
        author_name: req.user.name || req.user.full_name || req.user.username,
        author_avatar: req.user.avatar || null,
        author_verified: !!req.user.verified,
      };
      const postsCol = await mongo.getCollection('posts');
      if (postsCol) await postsCol.insertOne(post);
      db.posts.unshift(post);
      void typesense.indexPost(post);
      if (invalidateFeedCache) await invalidateFeedCache();
      const [enriched] = await enrichPosts([serializePost(post)], req.user.id);
      res.status(201).json({ post_id: post.id, ...mobilePost(enriched) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /* ------------------------ 5. Search (Typesense) ------------------------ */

  app.get('/api/mobile/search', authMiddleware, async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      const ql = q.toLowerCase().replace(/^#/, '');
      const type = String(req.query.type || 'all');
      const { posts } = await loadFeedPage(200, null, req.user.id);
      const byId = new Map(posts.map((p) => [String(p.id), p]));
      const hit = (...f) => !ql || f.some((x) => String(x || '').toLowerCase().includes(ql));

      let postHits = [];
      if (type === 'all' || type === 'posts') {
        const tsIds = await typesense.searchIds('posts', ql, 'text,author_username', 50);
        if (tsIds && tsIds.length) {
          const seen = new Set();
          for (const id of tsIds) { const p = byId.get(String(id)); if (p && !seen.has(String(id))) { seen.add(String(id)); postHits.push(p); } }
          for (const p of posts) if (hit(p.text, p.author?.username) && !seen.has(String(p.id))) { seen.add(String(p.id)); postHits.push(p); }
        } else {
          postHits = posts.filter((p) => hit(p.text, p.author?.username));
        }
      }

      let users = [];
      if (type === 'all' || type === 'users') {
        const usersCol = await coll('users');
        const tsUserIds = await typesense.searchIds('users', ql, 'username,name,bio', 20);
        let docs;
        if (tsUserIds && tsUserIds.length) {
          docs = (await Promise.all(tsUserIds.map((id) => findUserDocById(id)))).filter(Boolean);
        } else {
          docs = (await usersCol.find({}).toArray()).filter((u) => hit(u.username, u.name, u.full_name, u.bio)).slice(0, 20);
        }
        users = docs.map((u) => ({ id: String(u.id), username: u.username, avatar: u.avatar || null, verified: !!u.verified }));
      }

      let hashtags = [];
      if (type === 'all' || type === 'hashtags') {
        const counts = new Map();
        for (const p of posts) for (const raw of String(p.text || '').match(/#[\w]+/g) || []) {
          const tag = raw.slice(1).toLowerCase();
          if (!ql || tag.includes(ql)) counts.set(tag, (counts.get(tag) || 0) + 1);
        }
        hashtags = [...counts.entries()].map(([tag, post_count]) => ({ tag, post_count })).sort((a, b) => b.post_count - a.post_count);
      }

      res.json({ posts: postHits.map(mobilePost), users, hashtags });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /* ------------------------ 6. Messages ------------------------ */

  app.get('/api/mobile/messages/threads', authMiddleware, async (req, res) => {
    try {
      const threads = await messagesStore.listThreads(req.userId, req.user.username, findUserDocByUsername);
      const out = await Promise.all(
        threads.map(async (t) => {
          const peer = await findUserDocByUsername(t.username);
          return {
            id: t.username,
            recipient: { username: t.username, avatar: peer?.avatar || t.avatar || null },
            last_message: t.lastMessage || '',
            unread_count: Number(t.unread || 0),
            updated_at: t.time || nowIso(),
          };
        }),
      );
      res.json({ threads: out });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/mobile/messages/:thread_id/send', authMiddleware, writeLimit, async (req, res) => {
    try {
      const peerUsername = String(req.params.thread_id || '').replace(/^@/, '');
      const text = String(req.body?.text || '').trim();
      if (!text) return res.status(400).json({ error: 'text required' });
      const peer = await findUserDocByUsername(peerUsername);
      if (!peer) return res.status(404).json({ error: 'Recipient not found' });
      const doc = await messagesStore.sendDirectMessage({
        sender: { id: req.user.id, username: req.user.username },
        recipient: { id: peer.id, username: peer.username },
        text,
      });
      res.json({ message_id: doc.id, sent_at: doc.created_at });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  });

  /* ------------------------ 7. Calls (Agora) ------------------------ */

  app.post('/api/mobile/calls/token', authMiddleware, async (req, res) => {
    const appId = process.env.AGORA_APP_ID;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE;
    if (!appId || !appCertificate) {
      return res.status(503).json({ error: 'Calls are not configured (set AGORA_APP_ID and AGORA_APP_CERTIFICATE).' });
    }
    const channel = String(req.body?.channel || 'kliq365-call');
    const uid = parseInt(req.body?.uid, 10) || Math.floor(Math.random() * 100000);
    const role = String(req.body?.role || 'subscriber').toLowerCase() === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
    try {
      const token = RtcTokenBuilder.buildTokenWithUid(appId, appCertificate, channel, uid, role, ACCESS_TTL_SEC);
      res.json({ token, uid, channel, appId, expire: ACCESS_TTL_SEC });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/mobile/calls/incoming', authMiddleware, async (req, res) => {
    try {
      let incoming = [];
      try { incoming = (await callsAndPush.getIncomingForCallee(req.user.id)) || []; } catch (_) { incoming = []; }
      const first = incoming[0];
      if (!first) return res.json({ incoming: [] });
      const caller = first.callerId ? await findUserDocById(first.callerId) : null;
      res.json({
        call_id: first.callId || first.call_id || null,
        caller: caller ? { username: caller.username, avatar: caller.avatar || null } : (first.caller || null),
        expires_at: first.expiresAt || first.expires_at || null,
        incoming,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /* ------------------------ 8. Analytics ------------------------ */

  app.post('/api/mobile/analytics/track', async (req, res) => {
    try {
      const events = await coll('mobileAnalytics');
      await events.insertOne({
        id: genId('evt'),
        event: String(req.body?.event || 'unknown'),
        resource_id: req.body?.resource_id || null,
        device_id: req.body?.device_id || req.headers['x-device-id'] || null,
        app_version: req.body?.app_version || req.headers['x-app-version'] || null,
        platform: req.headers['x-platform'] || null,
        created_at: nowIso(),
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/mobile/analytics/crash', async (req, res) => {
    try {
      const b = req.body || {};
      const err = new Error(String(b.error_message || 'Mobile crash'));
      if (b.stack_trace) err.stack = String(b.stack_trace);
      const captured = sentryCapture
        ? sentryCapture(err, { source: 'mobile', platform: b.platform, app_version: b.app_version, device_id: b.device_id })
        : false;
      res.json({ ok: true, reported: !!captured });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  /* ------------------------ 9. Config ------------------------ */

  app.get('/api/mobile/config', (req, res) => {
    const base = String(process.env.PUBLIC_APP_URL || process.env.APP_ORIGIN || '').replace(/\/$/, '')
      || `${req.protocol}://${req.get('host')}`;
    const wsBase = base.replace(/^http/i, 'ws');
    res.json({
      api_url: base,
      ws_url: wsBase,
      agora_app_id: process.env.AGORA_APP_ID || null,
      features: {
        video_calls: Boolean(process.env.AGORA_APP_ID && process.env.AGORA_APP_CERTIFICATE),
        communities: true,
        marketplace: false,
        kliqtube: Boolean(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET),
      },
      version_min: versionConfig(String(req.query.platform || req.headers['x-platform'] || 'ios')).min,
    });
  });
}

module.exports = { registerMobileRoutes };
