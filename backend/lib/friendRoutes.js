'use strict';

/**
 * Friend requests (mutual, approval-based) — layered on top of the existing
 * one-way follow graph. Sending a request notifies the recipient; accepting it
 * makes you friends AND creates mutual follow edges so each of you sees the
 * other's posts. Declining just closes the request.
 *
 * Registered BEFORE the generic /api/:entity wildcard.
 *
 * Endpoints (all require auth):
 *   POST   /api/friends/request            { username }        -> send (or auto-accept a reverse request)
 *   GET    /api/friends/requests                               -> { incoming[], outgoing[] } (pending)
 *   POST   /api/friends/requests/:id/respond { accept }        -> accept/decline (recipient only)
 *   GET    /api/friends                                        -> accepted friends [KliqUser]
 *   GET    /api/friends/status/:username                       -> { status: none|requested|incoming|friends }
 *   DELETE /api/friends/:username                              -> unfriend
 */

function registerFriendRoutes(app, deps) {
  const { mongo, db, authMiddleware, writeLimit, findUserDocById, findUserDocByUsername, emitToUser } = deps;

  const nowIso = () => new Date().toISOString();
  const genId = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

  class MemColl {
    constructor(arr) { this.arr = arr; }
    _match(d, q) {
      return Object.entries(q).every(([k, v]) => {
        if (v && typeof v === 'object' && Array.isArray(v.$in)) return v.$in.includes(d[k]);
        return d[k] === v;
      });
    }
    find(q = {}) {
      const rows = this.arr.filter((d) => this._match(d, q));
      return { toArray: () => Promise.resolve(rows.map((r) => ({ ...r }))) };
    }
    findOne(q = {}) { const h = this.arr.find((d) => this._match(d, q)); return Promise.resolve(h ? { ...h } : null); }
    insertOne(doc) { this.arr.push(doc); return Promise.resolve({ insertedId: doc.id }); }
    updateOne(q, u) {
      const t = this.arr.find((d) => this._match(d, q));
      if (t && u.$set) Object.assign(t, u.$set);
      return Promise.resolve({ matchedCount: t ? 1 : 0 });
    }
    deleteOne(q) {
      const i = this.arr.findIndex((d) => this._match(d, q));
      if (i !== -1) this.arr.splice(i, 1);
      return Promise.resolve({ deletedCount: i !== -1 ? 1 : 0 });
    }
    deleteMany(q) {
      const before = this.arr.length;
      for (let i = this.arr.length - 1; i >= 0; i -= 1) if (this._match(this.arr[i], q)) this.arr.splice(i, 1);
      return Promise.resolve({ deletedCount: before - this.arr.length });
    }
  }
  async function coll(name) {
    const real = await mongo.getCollection(name);
    if (real) return real;
    if (!Array.isArray(db[name])) db[name] = [];
    return new MemColl(db[name]);
  }

  function toKliqUser(u) {
    if (!u) return null;
    return {
      id: String(u.id),
      username: u.username || '',
      displayName: u.name || u.full_name || u.displayName || u.username || '',
      avatarUrl: u.avatar || u.avatarUrl || undefined,
      verified: !!u.verified,
    };
  }

  /** Add a one-way follow edge (idempotent), matching the app's follows schema. */
  async function ensureFollow(followerId, followee) {
    const follows = await coll('follows');
    const existing = await follows.findOne({ follower_id: String(followerId), followee_username: followee.username });
    if (existing) return;
    await follows.insertOne({
      follower_id: String(followerId),
      followee_username: followee.username,
      followee_id: String(followee.id),
      created_at: nowIso(),
    });
    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      await usersCol.updateOne({ id: String(followerId) }, { $inc: { following: 1 } });
      await usersCol.updateOne({ id: String(followee.id) }, { $inc: { followers: 1 } });
    }
  }
  async function removeFollow(followerId, followeeUsername) {
    const follows = await coll('follows');
    await follows.deleteOne({ follower_id: String(followerId), followee_username: followeeUsername });
  }

  const notify = (userId, payload) => {
    try {
      emitToUser(String(userId), 'notification:new', { id: genId('ntf'), created_at: nowIso(), read: false, ...payload });
    } catch (_) {
      /* realtime best-effort */
    }
  };

  /** The request row (either direction) between two users, if any. */
  async function edgeBetween(aId, bId) {
    const fr = await coll('friendRequests');
    const list = await fr.find({}).toArray();
    return list.find(
      (r) =>
        (String(r.from_user_id) === String(aId) && String(r.to_user_id) === String(bId)) ||
        (String(r.from_user_id) === String(bId) && String(r.to_user_id) === String(aId)),
    );
  }

  app.post('/api/friends/request', authMiddleware, writeLimit, async (req, res) => {
    try {
      const me = req.user;
      const username = String(req.body?.username || '').trim().replace(/^@/, '').toLowerCase();
      if (!username) return res.status(400).json({ error: 'username required' });
      if (String(me.username || '').toLowerCase() === username) {
        return res.status(400).json({ error: 'You cannot friend yourself' });
      }
      const target = await findUserDocByUsername(username);
      if (!target) return res.status(404).json({ error: 'User not found' });

      const fr = await coll('friendRequests');
      const existing = await edgeBetween(me.id, target.id);
      if (existing) {
        if (existing.status === 'accepted') return res.json({ status: 'friends' });
        if (existing.status === 'pending') {
          // If THEY already requested ME, accept it now.
          if (String(existing.to_user_id) === String(me.id)) {
            await fr.updateOne({ id: existing.id }, { $set: { status: 'accepted', responded_at: nowIso() } });
            await ensureFollow(me.id, target);
            await ensureFollow(target.id, me);
            notify(target.id, { type: 'friend_accept', from_user_id: String(me.id), from_username: me.username, message: `@${me.username} accepted your friend request` });
            return res.json({ status: 'friends' });
          }
          return res.json({ status: 'requested' }); // my outgoing request already pending
        }
        // previously declined -> allow re-request by reopening
        await fr.updateOne({ id: existing.id }, { $set: { status: 'pending', from_user_id: String(me.id), from_username: me.username, to_user_id: String(target.id), to_username: target.username, created_at: nowIso(), responded_at: null } });
      } else {
        await fr.insertOne({
          id: genId('fr'),
          from_user_id: String(me.id),
          from_username: me.username,
          from_name: me.name || me.username,
          from_avatar: me.avatar || null,
          to_user_id: String(target.id),
          to_username: target.username,
          status: 'pending',
          created_at: nowIso(),
          responded_at: null,
        });
      }
      notify(target.id, { type: 'friend_request', from_user_id: String(me.id), from_username: me.username, message: `@${me.username} sent you a friend request` });
      return res.json({ status: 'requested' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/friends/requests', authMiddleware, async (req, res) => {
    try {
      const meId = String(req.user.id);
      const fr = await coll('friendRequests');
      const rows = (await fr.find({}).toArray()).filter((r) => r.status === 'pending');
      const incoming = [];
      const outgoing = [];
      for (const r of rows) {
        if (String(r.to_user_id) === meId) {
          const u = await findUserDocById(r.from_user_id);
          incoming.push({ id: r.id, createdAt: r.created_at, user: toKliqUser(u) || { id: r.from_user_id, username: r.from_username, displayName: r.from_name || r.from_username } });
        } else if (String(r.from_user_id) === meId) {
          const u = await findUserDocById(r.to_user_id);
          outgoing.push({ id: r.id, createdAt: r.created_at, user: toKliqUser(u) || { id: r.to_user_id, username: r.to_username, displayName: r.to_username } });
        }
      }
      incoming.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      outgoing.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      res.json({ incoming, outgoing });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/friends/requests/:id/respond', authMiddleware, writeLimit, async (req, res) => {
    try {
      const meId = String(req.user.id);
      const accept = req.body?.accept === true || req.body?.accept === 'true';
      const fr = await coll('friendRequests');
      const reqRow = await fr.findOne({ id: String(req.params.id) });
      if (!reqRow) return res.status(404).json({ error: 'Request not found' });
      if (String(reqRow.to_user_id) !== meId) return res.status(403).json({ error: 'Not your request to answer' });
      if (reqRow.status !== 'pending') return res.json({ ok: true, status: reqRow.status });

      if (accept) {
        await fr.updateOne({ id: reqRow.id }, { $set: { status: 'accepted', responded_at: nowIso() } });
        const me = req.user;
        const sender = await findUserDocById(reqRow.from_user_id);
        if (sender) {
          await ensureFollow(me.id, sender);
          await ensureFollow(sender.id, me);
          notify(sender.id, { type: 'friend_accept', from_user_id: meId, from_username: me.username, message: `@${me.username} accepted your friend request` });
        }
        return res.json({ ok: true, status: 'friends' });
      }
      await fr.updateOne({ id: reqRow.id }, { $set: { status: 'declined', responded_at: nowIso() } });
      return res.json({ ok: true, status: 'declined' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/friends', authMiddleware, async (req, res) => {
    try {
      const meId = String(req.user.id);
      const fr = await coll('friendRequests');
      const rows = (await fr.find({}).toArray()).filter(
        (r) => r.status === 'accepted' && (String(r.from_user_id) === meId || String(r.to_user_id) === meId),
      );
      const friends = [];
      for (const r of rows) {
        const otherId = String(r.from_user_id) === meId ? r.to_user_id : r.from_user_id;
        const u = await findUserDocById(otherId);
        if (u) friends.push(toKliqUser(u));
      }
      res.json(friends);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/friends/status/:username', authMiddleware, async (req, res) => {
    try {
      const me = req.user;
      const target = await findUserDocByUsername(String(req.params.username || '').replace(/^@/, ''));
      if (!target) return res.status(404).json({ error: 'User not found' });
      const edge = await edgeBetween(me.id, target.id);
      let status = 'none';
      if (edge) {
        if (edge.status === 'accepted') status = 'friends';
        else if (edge.status === 'pending') status = String(edge.from_user_id) === String(me.id) ? 'requested' : 'incoming';
      }
      res.json({ status });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/friends/:username', authMiddleware, async (req, res) => {
    try {
      const me = req.user;
      const target = await findUserDocByUsername(String(req.params.username || '').replace(/^@/, ''));
      if (!target) return res.status(404).json({ error: 'User not found' });
      const fr = await coll('friendRequests');
      const edge = await edgeBetween(me.id, target.id);
      if (edge) await fr.deleteOne({ id: edge.id });
      await removeFollow(me.id, target.username);
      await removeFollow(target.id, me.username);
      res.json({ ok: true, status: 'none' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
}

module.exports = { registerFriendRoutes };
