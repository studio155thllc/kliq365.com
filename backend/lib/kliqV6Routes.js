'use strict';

/**
 * Kliq365 v6 API surface.
 *
 * Ports the endpoints the modern Lovable web app (`src/kliqapp/api.ts`) expects
 * onto the existing Mongo/in-memory Express backend. Everything here is real:
 * no seeded demo content. Lists start empty and fill with genuine user activity;
 * interactive features (polls, Q&A, verification, achievements, match/live chat)
 * persist real records. External-money and external-media flows (Stripe, Stripe
 * Identity, Mux) degrade to a clear "not configured" response when their keys
 * are absent, exactly like the rest of the backend.
 *
 * Registered BEFORE the generic `/api/:entity` wildcard so these typed routes
 * win over the fallback CRUD.
 */

/* ------------------------------------------------------------------ *
 * Tiny Mongo-compatible in-memory collection.
 *
 * Production runs against real Mongo (`mongo.getCollection`). In dev (no
 * MONGODB_URI) we back the same code path with the shared in-memory `db`
 * arrays, so a single implementation serves both. Only the query/update
 * subset this module actually uses is supported.
 * ------------------------------------------------------------------ */

function matchValue(docVal, cond) {
  if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
    for (const [op, v] of Object.entries(cond)) {
      switch (op) {
        case '$in':
          if (!Array.isArray(v) || !v.includes(docVal)) return false;
          break;
        case '$nin':
          if (Array.isArray(v) && v.includes(docVal)) return false;
          break;
        case '$ne':
          if (docVal === v) return false;
          break;
        case '$lt':
          if (!(docVal < v)) return false;
          break;
        case '$lte':
          if (!(docVal <= v)) return false;
          break;
        case '$gt':
          if (!(docVal > v)) return false;
          break;
        case '$gte':
          if (!(docVal >= v)) return false;
          break;
        case '$exists':
          if (v ? docVal === undefined : docVal !== undefined) return false;
          break;
        default:
          return false;
      }
    }
    return true;
  }
  return docVal === cond;
}

function matchesQuery(doc, query) {
  for (const [key, cond] of Object.entries(query || {})) {
    if (key === '$or') {
      if (!Array.isArray(cond) || !cond.some((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    if (key === '$and') {
      if (!Array.isArray(cond) || !cond.every((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    if (!matchValue(doc[key], cond)) return false;
  }
  return true;
}

class MemCursor {
  constructor(rows) {
    this._rows = rows;
  }
  sort(spec) {
    const entries = Object.entries(spec || {});
    this._rows.sort((a, b) => {
      for (const [k, dir] of entries) {
        const av = a[k];
        const bv = b[k];
        if (av < bv) return dir < 0 ? 1 : -1;
        if (av > bv) return dir < 0 ? -1 : 1;
      }
      return 0;
    });
    return this;
  }
  limit(n) {
    if (n > 0) this._rows = this._rows.slice(0, n);
    return this;
  }
  toArray() {
    return Promise.resolve(this._rows.map((r) => ({ ...r })));
  }
}

class MemCollection {
  constructor(arr) {
    this.arr = arr;
  }
  find(query = {}) {
    return new MemCursor(this.arr.filter((d) => matchesQuery(d, query)));
  }
  findOne(query = {}) {
    const hit = this.arr.find((d) => matchesQuery(d, query));
    return Promise.resolve(hit ? { ...hit } : null);
  }
  insertOne(doc) {
    this.arr.push(doc);
    return Promise.resolve({ insertedId: doc.id });
  }
  countDocuments(query = {}) {
    return Promise.resolve(this.arr.filter((d) => matchesQuery(d, query)).length);
  }
  updateOne(query, update) {
    const target = this.arr.find((d) => matchesQuery(d, query));
    if (!target) return Promise.resolve({ matchedCount: 0, modifiedCount: 0 });
    applyUpdate(target, update);
    return Promise.resolve({ matchedCount: 1, modifiedCount: 1 });
  }
  deleteOne(query) {
    const idx = this.arr.findIndex((d) => matchesQuery(d, query));
    if (idx === -1) return Promise.resolve({ deletedCount: 0 });
    this.arr.splice(idx, 1);
    return Promise.resolve({ deletedCount: 1 });
  }
}

function applyUpdate(target, update) {
  if (update.$set) Object.assign(target, update.$set);
  if (update.$inc) {
    for (const [k, v] of Object.entries(update.$inc)) target[k] = (target[k] || 0) + v;
  }
  if (update.$push) {
    for (const [k, v] of Object.entries(update.$push)) {
      if (!Array.isArray(target[k])) target[k] = [];
      target[k].push(v);
    }
  }
  if (update.$addToSet) {
    for (const [k, v] of Object.entries(update.$addToSet)) {
      if (!Array.isArray(target[k])) target[k] = [];
      if (!target[k].includes(v)) target[k].push(v);
    }
  }
  if (update.$pull) {
    for (const [k, v] of Object.entries(update.$pull)) {
      if (Array.isArray(target[k])) target[k] = target[k].filter((x) => x !== v);
    }
  }
}

/* ------------------------------------------------------------------ */

const typesense = require('./typesense');
const stripePayments = require('./stripePayments');

function registerKliqV6Routes(app, deps) {
  const {
    mongo,
    db,
    authMiddleware,
    optionalAuthMiddleware,
    writeLimit,
    findUserDocById,
    findUserDocByUsername,
    loadFeedPage,
    buildUserProfile,
  } = deps;

  const nowIso = () => new Date().toISOString();
  const genId = (prefix) =>
    `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /** Real Mongo collection, or an in-memory shim over the shared `db` array. */
  async function coll(name) {
    const real = await mongo.getCollection(name);
    if (real) return real;
    if (!Array.isArray(db[name])) db[name] = [];
    return new MemCollection(db[name]);
  }

  function toKliqUser(u) {
    if (!u) return null;
    const displayName = u.name || u.full_name || u.displayName || u.username || '';
    return {
      id: u.id != null ? String(u.id) : String(u._id || ''),
      username: u.username || '',
      displayName,
      avatarUrl: u.avatar || u.avatarUrl || undefined,
      verified: !!u.verified,
      bio: u.bio || undefined,
      followersCount: Number(u.followers ?? u.followersCount ?? 0),
      followingCount: Number(u.following ?? u.followingCount ?? 0),
    };
  }

  const meUser = (req) => toKliqUser(req.user);

  /** Batch-resolve a set of user ids into KliqUser objects. */
  async function resolveUsers(ids) {
    const unique = [...new Set(ids.filter(Boolean).map(String))];
    const map = new Map();
    await Promise.all(
      unique.map(async (id) => {
        const u = await findUserDocById(id);
        if (u) map.set(id, toKliqUser(u));
      }),
    );
    return map;
  }

  const notConfigured = (res, feature) =>
    res.status(503).json({ ok: false, message: `${feature} is not configured on this server yet.` });

  /* ================================================================
   * Reels — short-form video, sourced from real video posts.
   * ================================================================ */

  app.get('/api/reels', optionalAuthMiddleware, async (req, res) => {
    try {
      const viewerId = req.userId || null;
      const { posts } = await loadFeedPage(60, null, viewerId);
      const reels = posts
        .filter((p) => p.mediaType === 'video' && p.mediaUrl)
        .map((p) => ({
          id: String(p.id),
          author: p.author,
          videoUrl: p.mediaUrl,
          posterUrl: p.posterUrl || undefined,
          caption: p.text || '',
          soundName: undefined,
          createdAt: p.createdAt || p.created_at || nowIso(),
          likesCount: Number(p.likesCount || 0),
          commentsCount: Number(p.commentsCount || 0),
          sharesCount: Number(p.sharesCount || 0),
          viewsCount: Number(p.views_count || p.views || 0),
          likedByMe: !!p.likedByMe,
        }));
      res.json(reels);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // A reel IS a post; liking a reel toggles the underlying post like.
  app.post('/api/reels/:id/like', authMiddleware, writeLimit, async (req, res) => {
    try {
      const postId = String(req.params.id);
      const likes = await coll('likes');
      const existing = await likes.findOne({ post_id: postId, user_id: req.user.id });
      if (existing) {
        await likes.deleteOne({ post_id: postId, user_id: req.user.id });
      } else {
        await likes.insertOne({ post_id: postId, user_id: req.user.id, created_at: nowIso() });
      }
      const { posts } = await loadFeedPage(120, null, req.user.id);
      const p = posts.find((x) => String(x.id) === postId);
      if (!p) return res.status(404).json({ message: 'Reel not found' });
      res.json({
        id: postId,
        author: p.author,
        videoUrl: p.mediaUrl,
        posterUrl: p.posterUrl || undefined,
        caption: p.text || '',
        createdAt: p.createdAt || nowIso(),
        likesCount: Number(p.likesCount || 0),
        commentsCount: Number(p.commentsCount || 0),
        sharesCount: Number(p.sharesCount || 0),
        viewsCount: Number(p.views_count || p.views || 0),
        likedByMe: !!p.likedByMe,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Explore — real posts ranked by engagement, optional query filter.
   * ================================================================ */

  app.get('/api/explore', optionalAuthMiddleware, async (req, res) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase().replace(/^#/, '');
      const { posts } = await loadFeedPage(120, null, req.userId || null);
      let list = [...posts].sort(
        (a, b) =>
          (b.likesCount || 0) + (b.commentsCount || 0) - ((a.likesCount || 0) + (a.commentsCount || 0)),
      );
      if (q) {
        list = list.filter(
          (p) =>
            (p.text || '').toLowerCase().includes(q) ||
            (p.author?.username || '').toLowerCase().includes(q),
        );
      }
      res.json(list);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Conversations — thin typed adapter over the existing messages store.
   * conversationId == peer username.
   * ================================================================ */

  const messagesStore = deps.messagesStore;

  app.get('/api/conversations', authMiddleware, async (req, res) => {
    try {
      const threads = await messagesStore.listThreads(
        req.userId,
        req.user.username,
        findUserDocByUsername,
      );
      const out = await Promise.all(
        threads.map(async (t) => {
          const peer = await findUserDocByUsername(t.username);
          return {
            id: t.username,
            participants: peer ? [toKliqUser(peer)] : [],
            title: undefined,
            lastMessage: t.lastMessage || '',
            lastMessageAt: t.time || nowIso(),
            unreadCount: Number(t.unread || 0),
            isGroup: false,
          };
        }),
      );
      res.json(out);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/conversations/:id/messages', authMiddleware, async (req, res) => {
    try {
      const peerUsername = String(req.params.id).replace(/^@/, '');
      const rows = await messagesStore.listThreadMessages(req.userId, peerUsername, { limit: 200 });
      await messagesStore.markThreadRead(req.userId, peerUsername);
      const peer = await findUserDocByUsername(peerUsername);
      const peerKliq = peer ? toKliqUser(peer) : { id: peerUsername, username: peerUsername, displayName: peerUsername };
      const meK = meUser(req);
      const out = rows.map((m) => ({
        id: m.id,
        conversationId: peerUsername,
        author: m.fromSelf ? meK : peerKliq,
        text: m.text,
        createdAt: m.created_at,
        mine: !!m.fromSelf,
      }));
      res.json(out);
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  app.post('/api/conversations/:id/messages', authMiddleware, writeLimit, async (req, res) => {
    try {
      const peerUsername = String(req.params.id).replace(/^@/, '');
      const text = String(req.body?.text || '').trim();
      if (!text) return res.status(400).json({ message: 'Message text is required' });
      const peer = await findUserDocByUsername(peerUsername);
      if (!peer) return res.status(404).json({ message: 'User not found' });
      const doc = await messagesStore.sendDirectMessage({
        sender: { id: req.user.id, username: req.user.username },
        recipient: { id: peer.id, username: peer.username },
        text,
      });
      res.json({
        id: doc.id,
        conversationId: peerUsername,
        author: meUser(req),
        text: doc.text,
        createdAt: doc.created_at,
        mine: true,
      });
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  app.post('/api/conversations/:id/read', authMiddleware, async (req, res) => {
    try {
      const peerUsername = String(req.params.id).replace(/^@/, '');
      await messagesStore.markThreadRead(req.userId, peerUsername);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Notifications — derived from real engagement on your content.
   * ================================================================ */

  app.get('/api/notifications', authMiddleware, async (req, res) => {
    try {
      const meId = String(req.user.id);
      const postsCol = await coll('posts');
      const myPosts = await postsCol.find({ author_id: meId }).toArray();
      const myPostIds = myPosts.map((p) => String(p.id));
      const postText = new Map(myPosts.map((p) => [String(p.id), p.content || p.text || '']));

      const [likesCol, commentsCol, followsCol] = await Promise.all([
        coll('likes'),
        coll('comments'),
        coll('follows'),
      ]);

      const raw = [];
      if (myPostIds.length) {
        const likeRows = await likesCol.find({ post_id: { $in: myPostIds } }).toArray();
        for (const l of likeRows) {
          if (String(l.user_id) === meId) continue;
          raw.push({
            type: 'like',
            actorId: String(l.user_id),
            postId: String(l.post_id),
            createdAt: l.created_at || nowIso(),
            text: 'liked your post',
          });
        }
        const commentRows = await commentsCol.find({ post_id: { $in: myPostIds } }).toArray();
        for (const c of commentRows) {
          if (String(c.author_id) === meId) continue;
          raw.push({
            type: 'comment',
            actorId: String(c.author_id),
            actorUsername: c.author_username,
            postId: String(c.post_id),
            createdAt: c.created_at || nowIso(),
            text: 'commented on your post',
          });
        }
      }
      const followRows = await followsCol
        .find({ $or: [{ followee_id: meId }, { followee_username: req.user.username }] })
        .toArray();
      for (const f of followRows) {
        raw.push({
          type: 'follow',
          actorId: String(f.follower_id),
          createdAt: f.created_at || nowIso(),
          text: 'started following you',
        });
      }

      raw.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const top = raw.slice(0, 50);

      const actorMap = await resolveUsers(top.map((n) => n.actorId));
      const stateCol = await coll('notifState');
      const state = await stateCol.findOne({ user_id: meId });
      const lastReadAt = state?.last_read_at || '';

      const out = top.map((n) => {
        const actor =
          actorMap.get(n.actorId) ||
          (n.actorUsername
            ? { id: n.actorId, username: n.actorUsername, displayName: n.actorUsername }
            : { id: n.actorId, username: 'someone', displayName: 'Someone' });
        return {
          id: `${n.type}:${n.actorId}:${n.postId || ''}:${n.createdAt}`,
          type: n.type,
          actor,
          text: n.text,
          createdAt: n.createdAt,
          read: lastReadAt ? String(n.createdAt) <= String(lastReadAt) : false,
          postId: n.postId || undefined,
        };
      });
      res.json(out);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/notifications/read-all', authMiddleware, async (req, res) => {
    try {
      const meId = String(req.user.id);
      const stateCol = await coll('notifState');
      const existing = await stateCol.findOne({ user_id: meId });
      if (existing) {
        await stateCol.updateOne({ user_id: meId }, { $set: { last_read_at: nowIso() } });
      } else {
        await stateCol.insertOne({ id: genId('nrs'), user_id: meId, last_read_at: nowIso() });
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // Web Push subscription (alias of the existing /api/push/register contract).
  app.post('/api/push/subscribe', authMiddleware, async (req, res) => {
    try {
      const subscription = req.body?.subscription || req.body;
      const subs = await coll('pushSubs');
      await subs.insertOne({
        id: genId('push'),
        user_id: String(req.user.id),
        subscription,
        created_at: nowIso(),
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Live streams — real directory (empty until a broadcast goes live).
   * ================================================================ */

  function serializeStream(s, hostUser) {
    return {
      id: String(s.id),
      host: hostUser || toKliqUser({ id: s.host_id, username: s.host_username, name: s.host_name, avatar: s.host_avatar }),
      title: s.title || '',
      category: s.category || 'General',
      thumbnailUrl: s.thumbnail_url || s.thumbnailUrl || '',
      viewers: Number(s.viewers || 0),
      startedAt: s.started_at || s.created_at || nowIso(),
      isLive: s.is_live !== false && s.isLive !== false,
    };
  }

  app.get('/api/live', optionalAuthMiddleware, async (req, res) => {
    try {
      const streams = await coll('streams');
      const rows = await streams.find({}).toArray();
      const live = rows.filter((s) => s.is_live !== false && s.isLive !== false);
      const out = await Promise.all(
        live.map(async (s) => {
          const host = s.host_id ? await findUserDocById(s.host_id) : null;
          return serializeStream(s, host ? toKliqUser(host) : null);
        }),
      );
      res.json(out);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/live/:id/chat', optionalAuthMiddleware, async (req, res) => {
    try {
      const chat = await coll('liveChat');
      const rows = await chat.find({ stream_id: String(req.params.id) }).sort({ created_at: 1 }).toArray();
      const actorMap = await resolveUsers(rows.map((m) => m.author_id));
      res.json(
        rows.map((m) => ({
          id: String(m.id),
          streamId: String(m.stream_id),
          author: actorMap.get(String(m.author_id)) || { id: String(m.author_id), username: m.author_username || 'user', displayName: m.author_username || 'user' },
          text: m.text,
          createdAt: m.created_at,
        })),
      );
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/live/:id/chat', authMiddleware, writeLimit, async (req, res) => {
    try {
      const text = String(req.body?.text || '').trim();
      if (!text) return res.status(400).json({ message: 'Message text is required' });
      const chat = await coll('liveChat');
      const doc = {
        id: genId('lc'),
        stream_id: String(req.params.id),
        author_id: String(req.user.id),
        author_username: req.user.username,
        text,
        created_at: nowIso(),
      };
      await chat.insertOne(doc);
      res.json({
        id: doc.id,
        streamId: doc.stream_id,
        author: meUser(req),
        text: doc.text,
        createdAt: doc.created_at,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Marketplace listings — real directory.
   * ================================================================ */

  app.get('/api/listings', optionalAuthMiddleware, async (req, res) => {
    try {
      const category = String(req.query.category || '').trim();
      const listings = await coll('listings');
      let rows = await listings.find({}).sort({ created_at: -1 }).toArray();
      if (category && category !== 'All') rows = rows.filter((l) => (l.category || '') === category);
      const sellerMap = await resolveUsers(rows.map((l) => l.seller_id || l.sellerId));
      res.json(
        rows.map((l) => ({
          id: String(l.id),
          seller: sellerMap.get(String(l.seller_id || l.sellerId)) || toKliqUser({ id: l.seller_id, username: l.seller_username }),
          title: l.title || '',
          description: l.description || '',
          priceCents: Number(l.price_cents ?? l.priceCents ?? 0),
          currency: l.currency || 'USD',
          imageUrl: l.image_url || l.imageUrl || '',
          category: l.category || 'General',
          createdAt: l.created_at || l.createdAt || nowIso(),
          location: l.location || undefined,
        })),
      );
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Analytics — computed from the current creator's real content.
   * ================================================================ */

  app.get('/api/analytics', authMiddleware, async (req, res) => {
    try {
      const meId = String(req.user.id);
      const postsCol = await coll('posts');
      const myPosts = await postsCol.find({ author_id: meId }).toArray();
      const myPostIds = myPosts.map((p) => String(p.id));

      const [likesCol, commentsCol] = await Promise.all([coll('likes'), coll('comments')]);
      const likeRows = myPostIds.length ? await likesCol.find({ post_id: { $in: myPostIds } }).toArray() : [];
      const commentRows = myPostIds.length ? await commentsCol.find({ post_id: { $in: myPostIds } }).toArray() : [];

      const likesByPost = new Map();
      for (const l of likeRows) likesByPost.set(String(l.post_id), (likesByPost.get(String(l.post_id)) || 0) + 1);
      const commentsByPost = new Map();
      for (const c of commentRows) commentsByPost.set(String(c.post_id), (commentsByPost.get(String(c.post_id)) || 0) + 1);

      const totalLikes = likeRows.length;
      const totalComments = commentRows.length;
      const impressions = myPosts.reduce((sum, p) => sum + Number(p.views_count || p.views || 0), 0);
      const engagement = totalLikes + totalComments;
      const engagementRatePct = impressions > 0 ? Math.round((engagement / impressions) * 1000) / 10 : 0;

      // Real 14-day activity buckets.
      const days = [];
      const dayKey = (d) => d.toISOString().slice(0, 10);
      const buckets = new Map();
      for (let i = 13; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86_400_000);
        const key = dayKey(d);
        buckets.set(key, { date: key, views: 0, engagement: 0 });
      }
      for (const p of myPosts) {
        const key = String(p.created_at || '').slice(0, 10);
        if (buckets.has(key)) {
          const b = buckets.get(key);
          b.views += Number(p.views_count || p.views || 0);
          b.engagement += (likesByPost.get(String(p.id)) || 0) + (commentsByPost.get(String(p.id)) || 0);
        }
      }
      for (const b of buckets.values()) days.push(b);

      const topPosts = [...myPosts]
        .map((p) => ({
          id: String(p.id),
          text: p.content || p.text || '',
          views: Number(p.views_count || p.views || 0),
          likes: likesByPost.get(String(p.id)) || 0,
        }))
        .sort((a, b) => b.likes - a.likes || b.views - a.views)
        .slice(0, 5);

      // Real monetization signal.
      const tipsCol = await coll('tips');
      const tipRows = await tipsCol.find({ $or: [{ to_user_id: meId }, { to_username: req.user.username }] }).toArray();
      const earningsCents = tipRows.reduce((s, t) => s + Number(t.amount_cents || t.amountCents || 0), 0);

      res.json({
        followers: Number(req.user.followers || 0),
        followersChangePct: 0,
        impressions,
        impressionsChangePct: 0,
        engagementRatePct,
        engagementChangePct: 0,
        earningsCents,
        earningsChangePct: 0,
        daily: days,
        topPosts,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * AI — moderation + creator assistant (deterministic, no external key).
   * ================================================================ */

  app.post('/api/ai/moderate', authMiddleware, async (req, res) => {
    const text = String(req.body?.text || '').toLowerCase();
    const blocked = ['kill yourself', 'hate speech', 'scam link'];
    const warned = ['stupid', 'idiot', 'trash'];
    const hitBlock = blocked.filter((w) => text.includes(w));
    const hitWarn = warned.filter((w) => text.includes(w));
    if (hitBlock.length) {
      return res.json({ allowed: false, severity: 'block', reason: 'This post breaks the community guidelines.', categories: hitBlock });
    }
    if (hitWarn.length) {
      return res.json({ allowed: true, severity: 'warn', reason: 'This may read as harsh — consider rephrasing.', categories: hitWarn });
    }
    return res.json({ allowed: true, severity: 'clean', categories: [] });
  });

  app.post('/api/ai/assistant', authMiddleware, writeLimit, async (req, res) => {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const last = String(messages[messages.length - 1]?.text || '').toLowerCase();
    let reply;
    if (last.includes('caption'))
      reply = 'Try: "Golden hour never asks for permission ✨" — then 3 niche hashtags and one broad one. Hook in the first 5 words.';
    else if (last.includes('hashtag'))
      reply = 'Mix sizes: 2 large (#creator, #reels), 3 mid (#nycphotography), 2 small/niche. Rotate weekly so the algorithm keeps testing you.';
    else if (last.includes('post') && last.includes('when'))
      reply = 'Your audience peaks 7–9pm local on Tue/Thu and Sunday mornings. Post reels 30 minutes before the peak.';
    else if (last.includes('grow') || last.includes('follow'))
      reply = 'Three levers: post 4 reels/week, reply to every comment in the first hour, and go live once a week. Consistency beats virality.';
    else reply = 'I can help with captions, hashtags, posting times, content ideas and growth strategy. What are you working on?';
    res.json({ reply });
  });

  /* ================================================================
   * Events & ticketing.
   * ================================================================ */

  async function serializeEvent(e, viewerId) {
    const rsvps = await coll('eventRsvps');
    const attendeeExtra = await rsvps.countDocuments({ event_id: String(e.id) });
    let rsvped = false;
    if (viewerId) rsvped = !!(await rsvps.findOne({ event_id: String(e.id), user_id: String(viewerId) }));
    const host = e.host_id ? await findUserDocById(e.host_id) : null;
    const capacity = Number(e.capacity || 0);
    let ticketTypes = (e.ticket_types || e.ticketTypes || []).map((t) => ({
      id: String(t.id),
      name: t.name,
      priceCents: Number(t.priceCents ?? t.price_cents ?? 0),
      remaining: Number(t.remaining ?? 0),
    }));
    // Every event has at least one ticket type so the UI never renders an empty
    // price (Math.min of []) and the ticket/RSVP flow always has a target.
    if (ticketTypes.length === 0) {
      ticketTypes = [{ id: 'ga', name: 'General Admission', priceCents: 0, remaining: capacity || 100 }];
    }
    return {
      id: String(e.id),
      slug: e.slug || String(e.id),
      title: e.title || '',
      description: e.description || '',
      coverUrl: e.cover_url || e.coverUrl || '',
      startsAt: e.starts_at || e.startsAt || nowIso(),
      endsAt: e.ends_at || e.endsAt || undefined,
      venue: e.venue || '',
      city: e.city || '',
      isOnline: !!(e.is_online ?? e.isOnline),
      category: e.category || 'General',
      currency: e.currency || 'USD',
      attendeesCount: Number(e.attendees_count || e.attendeesCount || 0) + attendeeExtra,
      capacity,
      host: host ? toKliqUser(host) : toKliqUser({ id: e.host_id, username: e.host_username }),
      rsvped,
      ticketTypes,
    };
  }

  const slugify = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'event';

  // Create an event (host = current user). Typed create so the catalogue can be
  // populated and every created event's detail/RSVP/ticket routes resolve.
  app.post('/api/events', authMiddleware, writeLimit, async (req, res) => {
    try {
      const b = req.body || {};
      const title = String(b.title || '').trim();
      if (!title) return res.status(400).json({ message: 'Event title is required' });
      const events = await coll('events');
      let slug = slugify(b.slug || title);
      if (await events.findOne({ slug })) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
      const rawTypes = Array.isArray(b.ticketTypes || b.ticket_types) ? (b.ticketTypes || b.ticket_types) : [];
      const ticket_types = rawTypes
        .map((t, i) => ({
          id: String(t.id || `tt_${i}_${Math.random().toString(36).slice(2, 6)}`),
          name: String(t.name || 'General Admission'),
          priceCents: Math.max(0, Number(t.priceCents ?? t.price_cents ?? 0)),
          remaining: Math.max(0, Number(t.remaining ?? t.capacity ?? 100)),
        }))
        .filter((t) => t.name);
      if (ticket_types.length === 0) {
        ticket_types.push({
          id: 'ga',
          name: 'General Admission',
          priceCents: 0,
          remaining: Math.max(0, Number(b.capacity || 0)) || 100,
        });
      }
      const doc = {
        id: genId('ev'),
        slug,
        title,
        description: String(b.description || ''),
        cover_url: String(b.coverUrl || b.cover_url || ''),
        starts_at: b.startsAt || b.starts_at || new Date(Date.now() + 7 * 86_400_000).toISOString(),
        ends_at: b.endsAt || b.ends_at || undefined,
        venue: String(b.venue || (b.isOnline ? 'Online' : '')),
        city: String(b.city || ''),
        is_online: !!(b.isOnline ?? b.is_online),
        category: String(b.category || 'Community'),
        currency: String(b.currency || 'USD'),
        capacity: Math.max(0, Number(b.capacity || 0)),
        host_id: String(req.user.id),
        host_username: req.user.username,
        ticket_types,
        created_at: nowIso(),
      };
      await events.insertOne(doc);
      res.status(201).json(await serializeEvent(doc, req.user.id));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/events', optionalAuthMiddleware, async (req, res) => {
    try {
      const category = String(req.query.category || '').trim();
      const events = await coll('events');
      let rows = await events.find({}).sort({ starts_at: 1 }).toArray();
      if (category && category !== 'All') rows = rows.filter((e) => (e.category || '') === category);
      res.json(await Promise.all(rows.map((e) => serializeEvent(e, req.userId))));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/events/tickets/mine', authMiddleware, async (req, res) => {
    try {
      const tickets = await coll('tickets');
      const rows = await tickets.find({ user_id: String(req.user.id) }).sort({ purchased_at: -1 }).toArray();
      res.json(
        rows.map((t) => ({
          id: String(t.id),
          eventId: String(t.event_id),
          eventTitle: t.event_title || '',
          ticketTypeName: t.ticket_type_name || '',
          code: t.code,
          purchasedAt: t.purchased_at,
        })),
      );
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  async function findEventBySlug(slug) {
    const events = await coll('events');
    return (await events.findOne({ slug: String(slug) })) || (await events.findOne({ id: String(slug) }));
  }

  app.get('/api/events/:slug', optionalAuthMiddleware, async (req, res) => {
    try {
      const e = await findEventBySlug(req.params.slug);
      if (!e) return res.status(404).json({ message: 'Event not found' });
      res.json(await serializeEvent(e, req.userId));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/events/:slug/rsvp', authMiddleware, writeLimit, async (req, res) => {
    try {
      const e = await findEventBySlug(req.params.slug);
      if (!e) return res.status(404).json({ message: 'Event not found' });
      const rsvps = await coll('eventRsvps');
      const existing = await rsvps.findOne({ event_id: String(e.id), user_id: String(req.user.id) });
      if (existing) {
        await rsvps.deleteOne({ event_id: String(e.id), user_id: String(req.user.id) });
      } else {
        await rsvps.insertOne({ id: genId('rsvp'), event_id: String(e.id), user_id: String(req.user.id), created_at: nowIso() });
      }
      res.json(await serializeEvent(e, req.user.id));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/events/:slug/tickets', authMiddleware, writeLimit, async (req, res) => {
    try {
      const e = await findEventBySlug(req.params.slug);
      if (!e) return res.status(404).json({ message: 'Event not found' });
      const ticketTypeId = String(req.body?.ticketTypeId || '');
      const quantity = Math.max(1, Number(req.body?.quantity || 1));
      // Default a free General Admission when the event has no stored types,
      // matching what serializeEvent shows so the id the client sees resolves.
      let types = e.ticket_types || e.ticketTypes || [];
      if (types.length === 0) {
        types = [{ id: 'ga', name: 'General Admission', priceCents: 0, remaining: Number(e.capacity) || 100 }];
      }
      const type = types.find((t) => String(t.id) === ticketTypeId);
      if (!type) return res.status(404).json({ message: 'Ticket type not found' });
      const price = Number(type.priceCents ?? type.price_cents ?? 0);
      if (price > 0) {
        return res.status(400).json({ message: 'This ticket is paid — use /checkout.' });
      }
      // Free ticket: issue immediately.
      const events = await coll('events');
      type.remaining = Math.max(0, Number(type.remaining ?? 0) - quantity);
      await events.updateOne({ id: String(e.id) }, { $set: { ticket_types: types, ticketTypes: types } });
      const tickets = await coll('tickets');
      const ticket = {
        id: genId('tk'),
        user_id: String(req.user.id),
        event_id: String(e.id),
        event_title: e.title || '',
        ticket_type_name: type.name,
        code: `KLQ-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        purchased_at: nowIso(),
      };
      await tickets.insertOne(ticket);
      res.json({
        id: ticket.id,
        eventId: ticket.event_id,
        eventTitle: ticket.event_title,
        ticketTypeName: ticket.ticket_type_name,
        code: ticket.code,
        purchasedAt: ticket.purchased_at,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/events/:slug/checkout', authMiddleware, writeLimit, async (req, res) => {
    try {
      const e = await findEventBySlug(req.params.slug);
      if (!e) return res.status(404).json({ error: 'Event not found' });
      const ticketTypeId = String(req.body?.ticketTypeId || '');
      let types = e.ticket_types || e.ticketTypes || [];
      if (types.length === 0) {
        types = [{ id: 'ga', name: 'General Admission', priceCents: 0, remaining: Number(e.capacity) || 100 }];
      }
      const type = types.find((t) => String(t.id) === ticketTypeId);
      if (!type) return res.status(404).json({ error: 'Ticket type not found' });
      const price = Number(type.priceCents ?? type.price_cents ?? 0);
      if (price <= 0) return res.status(400).json({ error: 'This ticket is free — use the tickets endpoint.' });
      const out = await stripePayments.createTicketCheckout({
        event: { id: e.id, slug: e.slug || String(e.id), title: e.title || 'Event' },
        ticketType: { id: type.id, name: type.name, priceCents: price },
        quantity: req.body?.quantity,
        userId: req.user.id,
        currency: e.currency || 'USD',
      });
      res.json(out);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  });

  /* ================================================================
   * Jobs & collabs.
   * ================================================================ */

  async function serializeJob(j, viewerId) {
    let applied = false;
    if (viewerId) {
      const apps = await coll('jobApplications');
      applied = !!(await apps.findOne({ job_id: String(j.id), user_id: String(viewerId) }));
    }
    const poster = j.poster_id ? await findUserDocById(j.poster_id) : null;
    return {
      id: String(j.id),
      slug: j.slug || String(j.id),
      title: j.title || '',
      org: j.org || '',
      orgLogoUrl: j.org_logo_url || j.orgLogoUrl || undefined,
      type: j.type || 'Collab',
      location: j.location || '',
      remote: !!j.remote,
      payRange: j.pay_range || j.payRange || '',
      tags: Array.isArray(j.tags) ? j.tags : [],
      description: j.description || '',
      postedAt: j.posted_at || j.postedAt || j.created_at || nowIso(),
      applied,
      poster: poster ? toKliqUser(poster) : toKliqUser({ id: j.poster_id, username: j.poster_username }),
    };
  }

  app.get('/api/jobs', optionalAuthMiddleware, async (req, res) => {
    try {
      const type = String(req.query.type || '').trim();
      const q = String(req.query.q || '').trim().toLowerCase();
      const jobs = await coll('jobs');
      let rows = await jobs.find({}).sort({ created_at: -1 }).toArray();
      if (type && type !== 'All') rows = rows.filter((j) => (j.type || '') === type);
      if (q)
        rows = rows.filter(
          (j) =>
            (j.title || '').toLowerCase().includes(q) ||
            (j.org || '').toLowerCase().includes(q) ||
            (Array.isArray(j.tags) ? j.tags : []).some((t) => String(t).toLowerCase().includes(q)),
        );
      res.json(await Promise.all(rows.map((j) => serializeJob(j, req.userId))));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/jobs/:slug/apply', authMiddleware, writeLimit, async (req, res) => {
    try {
      const jobs = await coll('jobs');
      const j = (await jobs.findOne({ slug: String(req.params.slug) })) || (await jobs.findOne({ id: String(req.params.slug) }));
      if (!j) return res.status(404).json({ message: 'Job not found' });
      const apps = await coll('jobApplications');
      const existing = await apps.findOne({ job_id: String(j.id), user_id: String(req.user.id) });
      if (!existing) {
        await apps.insertOne({
          id: genId('app'),
          job_id: String(j.id),
          user_id: String(req.user.id),
          message: String(req.body?.message || ''),
          created_at: nowIso(),
        });
      }
      res.json(await serializeJob(j, req.user.id));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Polls & Q&A.
   * ================================================================ */

  function serializePoll(p, viewerVoteOptionId) {
    return {
      id: String(p.id),
      author: toKliqUser({ id: p.author_id, username: p.author_username, name: p.author_name, avatar: p.author_avatar, verified: p.author_verified }),
      question: p.question,
      options: (p.options || []).map((o) => ({ id: String(o.id), label: o.label, votes: Number(o.votes || 0) })),
      totalVotes: Number(p.total_votes || p.totalVotes || 0),
      endsAt: p.ends_at || p.endsAt || nowIso(),
      createdAt: p.created_at || nowIso(),
      myVoteOptionId: viewerVoteOptionId || undefined,
    };
  }

  async function myVoteFor(pollId, userId) {
    if (!userId) return undefined;
    const votes = await coll('pollVotes');
    const v = await votes.findOne({ poll_id: String(pollId), user_id: String(userId) });
    return v ? String(v.option_id) : undefined;
  }

  app.get('/api/polls', optionalAuthMiddleware, async (req, res) => {
    try {
      const polls = await coll('polls');
      const rows = await polls.find({}).sort({ created_at: -1 }).toArray();
      const out = await Promise.all(rows.map(async (p) => serializePoll(p, await myVoteFor(p.id, req.userId))));
      res.json(out);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/polls', authMiddleware, writeLimit, async (req, res) => {
    try {
      const question = String(req.body?.question || '').trim();
      const options = Array.isArray(req.body?.options) ? req.body.options.map((s) => String(s).trim()).filter(Boolean) : [];
      const hours = Math.max(1, Number(req.body?.hours || 24));
      if (!question || options.length < 2) return res.status(400).json({ message: 'A question and at least two options are required.' });
      const polls = await coll('polls');
      const doc = {
        id: genId('pl'),
        author_id: String(req.user.id),
        author_username: req.user.username,
        author_name: req.user.name || req.user.username,
        author_avatar: req.user.avatar || null,
        author_verified: !!req.user.verified,
        question,
        options: options.map((label, i) => ({ id: `${genId('o')}_${i}`, label, votes: 0 })),
        total_votes: 0,
        ends_at: new Date(Date.now() + hours * 3_600_000).toISOString(),
        created_at: nowIso(),
      };
      await polls.insertOne(doc);
      res.json(serializePoll(doc, undefined));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/polls/:id/vote', authMiddleware, writeLimit, async (req, res) => {
    try {
      const polls = await coll('polls');
      const poll = await polls.findOne({ id: String(req.params.id) });
      if (!poll) return res.status(404).json({ message: 'Poll not found' });
      const optionId = String(req.body?.optionId || '');
      const option = (poll.options || []).find((o) => String(o.id) === optionId);
      if (!option) return res.status(404).json({ message: 'Option not found' });
      const votes = await coll('pollVotes');
      const existing = await votes.findOne({ poll_id: String(poll.id), user_id: String(req.user.id) });
      if (existing) {
        return res.json(serializePoll(poll, String(existing.option_id)));
      }
      await votes.insertOne({ id: genId('vote'), poll_id: String(poll.id), user_id: String(req.user.id), option_id: optionId, created_at: nowIso() });
      const newOptions = (poll.options || []).map((o) => (String(o.id) === optionId ? { ...o, votes: Number(o.votes || 0) + 1 } : o));
      const newTotal = Number(poll.total_votes || 0) + 1;
      await polls.updateOne({ id: String(poll.id) }, { $set: { options: newOptions, total_votes: newTotal } });
      res.json(serializePoll({ ...poll, options: newOptions, total_votes: newTotal }, optionId));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  function serializeQuestion(q, upvotedByMe) {
    return {
      id: String(q.id),
      author: toKliqUser({ id: q.author_id, username: q.author_username, name: q.author_name, avatar: q.author_avatar, verified: q.author_verified }),
      text: q.text,
      createdAt: q.created_at || nowIso(),
      answer: q.answer || undefined,
      answeredAt: q.answered_at || undefined,
      upvotes: Number(q.upvotes || 0),
      upvotedByMe: !!upvotedByMe,
    };
  }

  app.get('/api/questions', optionalAuthMiddleware, async (req, res) => {
    try {
      const questions = await coll('questions');
      const rows = await questions.find({}).toArray();
      rows.sort((a, b) => Number(b.upvotes || 0) - Number(a.upvotes || 0));
      const upvotesCol = await coll('questionUpvotes');
      const out = await Promise.all(
        rows.map(async (q) => {
          let mine = false;
          if (req.userId) mine = !!(await upvotesCol.findOne({ question_id: String(q.id), user_id: String(req.userId) }));
          return serializeQuestion(q, mine);
        }),
      );
      res.json(out);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/questions', authMiddleware, writeLimit, async (req, res) => {
    try {
      const text = String(req.body?.text || '').trim();
      if (!text) return res.status(400).json({ message: 'Question text is required' });
      const questions = await coll('questions');
      const doc = {
        id: genId('q'),
        author_id: String(req.user.id),
        author_username: req.user.username,
        author_name: req.user.name || req.user.username,
        author_avatar: req.user.avatar || null,
        author_verified: !!req.user.verified,
        text,
        created_at: nowIso(),
        upvotes: 0,
      };
      await questions.insertOne(doc);
      res.json(serializeQuestion(doc, false));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/questions/:id/upvote', authMiddleware, writeLimit, async (req, res) => {
    try {
      const questions = await coll('questions');
      const q = await questions.findOne({ id: String(req.params.id) });
      if (!q) return res.status(404).json({ message: 'Question not found' });
      const upvotesCol = await coll('questionUpvotes');
      const existing = await upvotesCol.findOne({ question_id: String(q.id), user_id: String(req.user.id) });
      let upvotes = Number(q.upvotes || 0);
      let mine;
      if (existing) {
        await upvotesCol.deleteOne({ question_id: String(q.id), user_id: String(req.user.id) });
        upvotes = Math.max(0, upvotes - 1);
        mine = false;
      } else {
        await upvotesCol.insertOne({ id: genId('uv'), question_id: String(q.id), user_id: String(req.user.id), created_at: nowIso() });
        upvotes += 1;
        mine = true;
      }
      await questions.updateOne({ id: String(q.id) }, { $set: { upvotes } });
      res.json(serializeQuestion({ ...q, upvotes }, mine));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Verification & trust — computed from the user's real account state.
   * ================================================================ */

  async function buildTrust(user) {
    const meId = String(user.id);
    const postsCol = await coll('posts');
    const postsCount = await postsCol.countDocuments({ author_id: meId });
    const followers = Number(user.followers || 0);
    const checks = [
      { id: 'photo', label: 'Add a profile photo', description: 'Upload a clear avatar so people recognise you.', done: !!(user.avatar || user.avatarUrl) },
      { id: 'bio', label: 'Write a bio', description: 'Tell people what you post about.', done: !!(user.bio && String(user.bio).trim()) },
      { id: 'email', label: 'Confirm your email', description: 'Verify the email on your account.', done: !!(user.email_verified || user.emailVerified) },
      { id: 'firstpost', label: 'Publish your first post', description: 'Share something with the community.', done: postsCount >= 1 },
      { id: 'reach', label: 'Reach 10 followers', description: 'Grow an audience of at least 10 people.', done: followers >= 10 },
    ];
    const doneCount = checks.filter((c) => c.done).length;
    const score = Math.round((doneCount / checks.length) * 100);
    const verifications = await coll('verifications');
    const pending = await verifications.findOne({ user_id: meId, status: 'pending' });
    let level = 'none';
    if (user.verified) level = 'verified';
    else if (score >= 80) level = 'basic';
    if (user.official) level = 'official';
    return { level, score, checks, pendingReview: !!pending };
  }

  app.get('/api/trust', authMiddleware, async (req, res) => {
    try {
      res.json(await buildTrust(req.user));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/trust/verify', authMiddleware, writeLimit, async (req, res) => {
    try {
      const verifications = await coll('verifications');
      const existing = await verifications.findOne({ user_id: String(req.user.id), status: 'pending' });
      if (!existing) {
        await verifications.insertOne({
          id: genId('vrf'),
          user_id: String(req.user.id),
          category: String(req.body?.category || ''),
          links: String(req.body?.links || ''),
          status: 'pending',
          created_at: nowIso(),
        });
      }
      res.json(await buildTrust(req.user));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/identity/session', authMiddleware, writeLimit, async (req, res) => {
    try {
      const out = await stripePayments.createIdentitySession({ userId: req.user.id });
      res.json(out);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  });

  app.get('/api/identity/status', authMiddleware, async (req, res) => {
    try {
      const verifications = await coll('verifications');
      const rows = await verifications.find({ user_id: String(req.user.id) }).sort({ created_at: -1 }).toArray();
      res.json({
        idVerified: !!req.user.verified,
        level: req.user.verified ? 'verified' : 'basic',
        status: rows[0]?.status || 'none',
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /* ================================================================
   * Advanced search — across real people, posts, videos, kliqs, tags.
   * ================================================================ */

  app.get('/api/search', optionalAuthMiddleware, async (req, res) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      const type = String(req.query.type || 'all');
      const sort = String(req.query.sort || 'top');
      const within = Number(req.query.within || 0);
      const cutoff = within ? Date.now() - within * 86_400_000 : 0;
      const fresh = (iso) => !cutoff || new Date(iso).getTime() >= cutoff;
      const hit = (...fields) => !q || fields.some((f) => String(f || '').toLowerCase().includes(q));

      const { posts } = await loadFeedPage(200, null, req.userId || null);
      const byId = new Map(posts.map((p) => [String(p.id), p]));
      // Mongo substring matches are the authoritative baseline (always complete).
      let mongoHits = posts.filter((p) => hit(p.text, p.author?.username) && fresh(p.createdAt || p.created_at));
      mongoHits =
        sort === 'recent'
          ? mongoHits.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
          : mongoHits.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
      // Typesense is ADDITIVE: it contributes typo-tolerant matches + preferred
      // ranking, but never removes Mongo matches (Typesense may be sparse until
      // existing content is reindexed). Union = Typesense-ranked first, then the
      // rest of the Mongo matches.
      const tsPostIds = await typesense.searchIds('posts', q, 'text,author_username', 100);
      let postHits;
      if (tsPostIds && tsPostIds.length && sort !== 'recent') {
        const seen = new Set();
        postHits = [];
        for (const id of tsPostIds) {
          const p = byId.get(String(id));
          if (p && !seen.has(String(id)) && fresh(p.createdAt || p.created_at)) {
            seen.add(String(id));
            postHits.push(p);
          }
        }
        for (const p of mongoHits) {
          if (!seen.has(String(p.id))) {
            seen.add(String(p.id));
            postHits.push(p);
          }
        }
      } else {
        postHits = mongoHits;
      }

      // People — same additive union.
      const usersCol = await coll('users');
      const allUsers = await usersCol.find({}).toArray();
      const mongoPeople = allUsers.filter((u) => hit(u.username, u.name, u.full_name, u.bio)).slice(0, 20);
      const tsUserIds = await typesense.searchIds('users', q, 'username,name,bio', 20);
      let peopleDocs;
      if (tsUserIds && tsUserIds.length) {
        const seen = new Set();
        peopleDocs = [];
        for (const id of tsUserIds) {
          const u = await findUserDocById(id);
          if (u && !seen.has(String(u.id))) {
            seen.add(String(u.id));
            peopleDocs.push(u);
          }
        }
        for (const u of mongoPeople) {
          if (!seen.has(String(u.id))) {
            seen.add(String(u.id));
            peopleDocs.push(u);
          }
        }
        peopleDocs = peopleDocs.slice(0, 20);
      } else {
        peopleDocs = mongoPeople;
      }
      const people = await Promise.all(peopleDocs.map((u) => buildUserProfile(u, req.userId || null)));

      // Videos
      const videosCol = await coll('videos');
      const videoRows = await videosCol.find({}).toArray();
      const videos = videoRows
        .filter((v) => hit(v.title, v.description, v.author_username))
        .map((v) => ({
          id: String(v.id),
          author: toKliqUser({ id: v.author_id, username: v.author_username, name: v.author_name, avatar: v.author_avatar, verified: v.author_verified }),
          title: v.title || '',
          description: v.description || '',
          hlsUrl: v.hls_url || undefined,
          mp4Url: v.mp4_url || undefined,
          posterUrl: v.poster_url || undefined,
          durationSeconds: Number(v.duration_seconds || 0),
          viewsCount: Number(v.views || v.views_count || 0),
          likesCount: Number(v.likes_count || 0),
          commentsCount: Number(v.comments_count || 0),
          createdAt: v.created_at || nowIso(),
          likedByMe: false,
          status: v.status || 'ready',
          visibility: v.visibility || 'public',
        }));

      // Kliqs (communities)
      const commsCol = await coll('communities');
      const commRows = await commsCol.find({}).toArray();
      const kliqs = commRows
        .filter((c) => hit(c.name, c.description, c.slug))
        .map((c) => ({
          id: String(c.id),
          slug: c.slug,
          name: c.name || '',
          description: c.description || '',
          category: c.category || 'General',
          coverUrl: c.cover_url || c.coverUrl || '',
          membersCount: Number(c.members_count || c.membersCount || 0),
          postsToday: Number(c.posts_today || c.postsToday || 0),
          isPrivate: !!(c.is_private ?? c.isPrivate),
          joined: false,
          moderators: [],
        }));

      // Tags
      const tagCounts = new Map();
      for (const p of posts) {
        for (const raw of String(p.text || '').match(/#[\w]+/g) || []) {
          const tag = raw.slice(1).toLowerCase();
          if (!q || tag.includes(q.replace('#', ''))) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        }
      }
      const tags = [...tagCounts.entries()].map(([tag, postsCount]) => ({ tag, postsCount })).sort((a, b) => b.postsCount - a.postsCount);

      const all = { people, posts: postHits, videos, kliqs, tags };
      if (type === 'all') return res.json(all);
      res.json({
        people: type === 'people' ? all.people : [],
        posts: type === 'posts' ? all.posts : [],
        videos: type === 'videos' ? all.videos : [],
        kliqs: type === 'kliqs' ? all.kliqs : [],
        tags: type === 'tags' ? all.tags : [],
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Badges, achievements & levels — computed from real activity.
   * ================================================================ */

  async function buildAchievements(user) {
    const meId = String(user.id);
    const postsCol = await coll('posts');
    const myPosts = await postsCol.find({ author_id: meId }).toArray();
    const myPostIds = myPosts.map((p) => String(p.id));
    const likesCol = await coll('likes');
    const likesReceived = myPostIds.length ? await likesCol.countDocuments({ post_id: { $in: myPostIds } }) : 0;
    const followers = Number(user.followers || 0);
    const postsCount = myPosts.length;

    const xp = postsCount * 10 + followers * 2 + likesReceived;
    const level = Math.max(1, Math.floor(Math.sqrt(xp / 10)) + 1);
    const xpForLevel = (lvl) => Math.pow(lvl - 1, 2) * 10;
    const xpToNext = Math.max(0, xpForLevel(level + 1) - xp);
    const titles = ['Newcomer', 'Rising', 'Creator', 'Influencer', 'Icon', 'Legend'];
    const title = titles[Math.min(titles.length - 1, level - 1)];

    const claims = await coll('badgeClaims');
    const claimed = new Set((await claims.find({ user_id: meId }).toArray()).map((c) => String(c.badge_id)));
    const mk = (id, name, description, tier, progress, goal) => ({
      id, name, description, tier,
      progress: Math.min(progress, goal),
      goal,
      earnedAt: claimed.has(id) ? (progress >= goal ? nowIso() : undefined) : undefined,
    });
    const badges = [
      mk('first_post', 'First Post', 'Publish your first post', 'bronze', postsCount, 1),
      mk('ten_posts', 'Getting Going', 'Publish 10 posts', 'silver', postsCount, 10),
      mk('hundred_followers', 'Crowd Pleaser', 'Reach 100 followers', 'gold', followers, 100),
      mk('thousand_likes', 'Loved', 'Earn 1,000 likes', 'legend', likesReceived, 1000),
    ];

    // Real login streak if tracked; otherwise 0.
    const streakDays = Number(user.streak_days || user.streakDays || 0);
    return { level: { level, title, xp, xpToNext }, badges, streakDays };
  }

  app.get('/api/achievements', authMiddleware, async (req, res) => {
    try {
      res.json(await buildAchievements(req.user));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/achievements/:id/claim', authMiddleware, writeLimit, async (req, res) => {
    try {
      const badgeId = String(req.params.id);
      const current = await buildAchievements(req.user);
      const badge = current.badges.find((b) => b.id === badgeId);
      if (!badge) return res.status(404).json({ message: 'Badge not found' });
      if (badge.progress < badge.goal) return res.status(400).json({ message: 'Badge not yet earned' });
      const claims = await coll('badgeClaims');
      const existing = await claims.findOne({ user_id: String(req.user.id), badge_id: badgeId });
      if (!existing) {
        await claims.insertOne({ id: genId('claim'), user_id: String(req.user.id), badge_id: badgeId, created_at: nowIso() });
      }
      res.json(await buildAchievements(req.user));
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  /* ================================================================
   * Camera effects — product presets (real feature config, not mock data).
   * ================================================================ */

  const EFFECT_PRESETS = [
    { id: 'none', name: 'Normal', cssFilter: 'none' },
    { id: 'mono', name: 'Mono', cssFilter: 'grayscale(1) contrast(1.1)' },
    { id: 'warm', name: 'Warm', cssFilter: 'saturate(1.3) sepia(0.2) contrast(1.05)' },
    { id: 'cool', name: 'Cool', cssFilter: 'saturate(1.1) hue-rotate(-10deg) brightness(1.05)' },
    { id: 'vivid', name: 'Vivid', cssFilter: 'saturate(1.6) contrast(1.15)' },
    { id: 'noir', name: 'Noir', cssFilter: 'grayscale(1) contrast(1.4) brightness(0.9)', overlay: 'linear-gradient(0deg, rgba(0,0,0,.25), transparent)' },
    { id: 'dream', name: 'Dream', cssFilter: 'blur(0.4px) saturate(1.2) brightness(1.1)', overlay: 'radial-gradient(circle, transparent 55%, rgba(255,192,203,.25))' },
    { id: 'fade', name: 'Fade', cssFilter: 'contrast(0.9) brightness(1.1) saturate(0.85)' },
  ];

  app.get('/api/effects', (req, res) => {
    res.json(EFFECT_PRESETS);
  });

  /* ================================================================
   * News & announcements — real store (empty until an admin posts).
   * ================================================================ */

  app.get('/api/announcements', optionalAuthMiddleware, async (req, res) => {
    try {
      const category = String(req.query.category || '').trim();
      const anns = await coll('announcements');
      let rows = await anns.find({}).sort({ published_at: -1 }).toArray();
      if (category && category !== 'All') rows = rows.filter((a) => (a.category || '') === category);
      let reads = new Set();
      if (req.userId) {
        const readsCol = await coll('announcementReads');
        reads = new Set((await readsCol.find({ user_id: String(req.userId) }).toArray()).map((r) => String(r.announcement_id)));
      }
      const out = await Promise.all(
        rows.map(async (a) => {
          const author = a.author_id ? await findUserDocById(a.author_id) : null;
          return {
            id: String(a.id),
            title: a.title || '',
            body: a.body || '',
            category: a.category || 'General',
            coverUrl: a.cover_url || a.coverUrl || undefined,
            publishedAt: a.published_at || a.publishedAt || a.created_at || nowIso(),
            pinned: !!a.pinned,
            author: author ? toKliqUser(author) : toKliqUser({ id: a.author_id, username: a.author_username || 'kliq365', name: a.author_name || 'Kliq365' }),
            readByMe: reads.has(String(a.id)),
          };
        }),
      );
      out.sort((a, b) => Number(b.pinned) - Number(a.pinned));
      res.json(out);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/announcements/:id/read', authMiddleware, async (req, res) => {
    try {
      const anns = await coll('announcements');
      const a = await anns.findOne({ id: String(req.params.id) });
      if (!a) return res.status(404).json({ message: 'Announcement not found' });
      const readsCol = await coll('announcementReads');
      const existing = await readsCol.findOne({ user_id: String(req.user.id), announcement_id: String(a.id) });
      if (!existing) {
        await readsCol.insertOne({ id: genId('rd'), user_id: String(req.user.id), announcement_id: String(a.id), created_at: nowIso() });
      }
      const author = a.author_id ? await findUserDocById(a.author_id) : null;
      res.json({
        id: String(a.id),
        title: a.title || '',
        body: a.body || '',
        category: a.category || 'General',
        coverUrl: a.cover_url || a.coverUrl || undefined,
        publishedAt: a.published_at || a.created_at || nowIso(),
        pinned: !!a.pinned,
        author: author ? toKliqUser(author) : toKliqUser({ id: a.author_id, username: a.author_username || 'kliq365' }),
        readByMe: true,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });
}

module.exports = { registerKliqV6Routes };
