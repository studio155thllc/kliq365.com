'use strict';

/** Mobile auth: login, register, refresh, logout. */
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { assertRealPhotoUrl } = require('../../lib/photo');
const { mUser, upsertDevice, nowIso, genId } = require('./shared');

module.exports = function authRoutes(router, ctx) {
  const {
    coll,
    mongo,
    db,
    tokenManager,
    typesenseClient,
    mobileAuth,
    findUserDocByEmail,
    findUserDocByUsername,
    validatePasswordStrength,
  } = ctx;

  async function issueRefresh(userId, deviceId, platform) {
    const raw = tokenManager.newRefreshToken();
    const refresh = await coll('mobileRefreshTokens');
    await refresh.insertOne({
      id: genId('rt'),
      token_hash: tokenManager.hash(raw),
      user_id: String(userId),
      device_id: deviceId || null,
      platform: platform || null,
      created_at: nowIso(),
      expires_at: tokenManager.refreshExpiry(),
      revoked: false,
    });
    return raw;
  }

  // POST /auth/login
  router.post('/auth/login', async (req, res, next) => {
    try {
      const { email, password, device_id, platform } = req.body || {};
      const emailNorm = String(email || '').trim().toLowerCase();
      if (!emailNorm || !password) return res.status(400).json({ error: 'Email and password are required' });
      const user = await findUserDocByEmail(emailNorm);
      if (!user || !user.password || !(await bcrypt.compare(String(password), user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const token = tokenManager.issueAccess(user.id);
      const refresh_token = await issueRefresh(user.id, device_id, platform);
      if (device_id) await upsertDevice(coll, user.id, req.body || {}, req.headers);
      return res.json({ token, refresh_token, user: mUser(user), expires_in: tokenManager.ACCESS_TTL_SEC });
    } catch (err) {
      return next(err);
    }
  });

  // POST /auth/register — enforces the real-photo policy, mirrors web signup.
  router.post('/auth/register', async (req, res, next) => {
    try {
      if (process.env.REGISTRATION_OPEN === 'false') return res.status(403).json({ error: 'Registration is currently closed' });
      const { email, password, name, username, avatar, device_id, platform } = req.body || {};
      const emailNorm = String(email || '').trim().toLowerCase();
      if (!emailNorm || !password) return res.status(400).json({ error: 'Email and password are required' });

      const pw = validatePasswordStrength(password);
      if (!pw.ok) return res.status(400).json({ error: pw.message });

      let avatarUrl;
      try {
        avatarUrl = assertRealPhotoUrl(avatar);
      } catch (photoErr) {
        return res.status(photoErr.status || 400).json({ error: photoErr.message });
      }

      const normUsername =
        String(username || emailNorm.split('@')[0] || '').trim().replace(/^@/, '').replace(/\s/g, '').toLowerCase() ||
        String(emailNorm.split('@')[0] || '').toLowerCase();
      if (!normUsername || normUsername.length < 3) return res.status(400).json({ error: 'Username must be at least 3 characters' });
      if (!/^[a-z0-9_]+$/.test(normUsername)) return res.status(400).json({ error: 'Username may only contain letters, numbers, and underscores' });

      if (await findUserDocByEmail(emailNorm)) return res.status(400).json({ error: 'User already exists' });
      if (await findUserDocByUsername(normUsername)) return res.status(400).json({ error: 'Username already taken' });

      const hashedPassword = await bcrypt.hash(String(password), 10);
      const baseName = name || emailNorm.split('@')[0];
      const user = {
        id: crypto.randomUUID(),
        email: emailNorm,
        password: hashedPassword,
        name: baseName,
        username: normUsername,
        full_name: baseName,
        avatar: avatarUrl,
        bio: null,
        role: 'user',
        verified: false,
        created_at: nowIso(),
      };
      const usersCol = await mongo.getCollection('users');
      if (usersCol) {
        try {
          await usersCol.insertOne(user);
        } catch (insertErr) {
          if (insertErr?.code === 11000) return res.status(400).json({ error: 'Email or username already in use' });
          throw insertErr;
        }
      }
      if (!db.users.find((u) => u.email === emailNorm)) db.users.push({ ...user });
      void typesenseClient.indexUser(user);

      const token = tokenManager.issueAccess(user.id);
      const refresh_token = await issueRefresh(user.id, device_id, platform);
      if (device_id) await upsertDevice(coll, user.id, req.body || {}, req.headers);
      return res.status(201).json({ token, refresh_token, user: mUser(user), expires_in: tokenManager.ACCESS_TTL_SEC });
    } catch (err) {
      return next(err);
    }
  });

  // POST /auth/refresh
  router.post('/auth/refresh', async (req, res, next) => {
    try {
      const raw = String(req.body?.refresh_token || '');
      if (!raw) return res.status(400).json({ error: 'refresh_token required' });
      const refresh = await coll('mobileRefreshTokens');
      const row = await refresh.findOne({ token_hash: tokenManager.hash(raw) });
      if (!row || row.revoked || new Date(row.expires_at).getTime() < Date.now()) {
        return res.status(401).json({ error: 'Invalid or expired refresh token' });
      }
      return res.json({ token: tokenManager.issueAccess(row.user_id), expires_in: tokenManager.ACCESS_TTL_SEC });
    } catch (err) {
      return next(err);
    }
  });

  // POST /auth/logout
  router.post('/auth/logout', mobileAuth, async (req, res, next) => {
    try {
      const deviceId = String(req.body?.device_id || req.headers['x-device-id'] || '');
      const refresh = await coll('mobileRefreshTokens');
      if (deviceId) await refresh.deleteMany({ user_id: String(req.user.id), device_id: deviceId });
      else await refresh.deleteMany({ user_id: String(req.user.id) });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });
};
