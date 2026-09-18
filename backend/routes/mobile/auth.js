'use strict';

/** Mobile auth: login, register, refresh, logout. */
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { assertRealPhotoUrl } = require('../../lib/photo');
const { getRedis } = require('../../lib/redis');
const { mUser, upsertDevice, nowIso, genId } = require('./shared');

module.exports = function authRoutes(router, ctx) {
  const {
    coll,
    mongo,
    db,
    tokenManager,
    typesenseClient,
    findUserDocByEmail,
    findUserDocByUsername,
    validatePasswordStrength,
  } = ctx;

  const storeKey = (raw) => `mobile:refresh:${tokenManager.hash(raw)}`;

  // Refresh-token store: Redis when available, DB collection otherwise.
  async function putRefresh(userId, deviceId, platform, appVersion, raw) {
    const r = getRedis();
    if (r) {
      try {
        await r.setEx(
          storeKey(raw),
          tokenManager.refreshTtlSec(),
          JSON.stringify({ user_id: String(userId), device_id: deviceId || null, platform: platform || null, app_version: appVersion || null }),
        );
        return;
      } catch (_) { /* fall through to DB */ }
    }
    const refresh = await coll('mobileRefreshTokens');
    await refresh.insertOne({
      id: genId('rt'),
      token_hash: tokenManager.hash(raw),
      user_id: String(userId),
      device_id: deviceId || null,
      platform: platform || null,
      app_version: appVersion || null,
      created_at: nowIso(),
      expires_at: tokenManager.refreshExpiry(),
      revoked: false,
    });
  }

  async function getRefresh(raw) {
    const r = getRedis();
    if (r) {
      try {
        const v = await r.get(storeKey(raw));
        return v ? JSON.parse(v) : null;
      } catch (_) { /* fall through to DB */ }
    }
    const refresh = await coll('mobileRefreshTokens');
    const row = await refresh.findOne({ token_hash: tokenManager.hash(raw) });
    if (!row || row.revoked || new Date(row.expires_at).getTime() < Date.now()) return null;
    return row;
  }

  async function delRefreshToken(raw) {
    const r = getRedis();
    if (r) { try { await r.del(storeKey(raw)); } catch (_) { /* ignore */ } }
    const refresh = await coll('mobileRefreshTokens');
    await refresh.deleteMany({ token_hash: tokenManager.hash(raw) });
  }

  async function delRefreshForUser(userId, deviceId) {
    // Redis keys are hashed by token, so a broad revoke is best-effort on the DB
    // store; Redis entries expire via TTL. (Token-specific logout is exact.)
    const refresh = await coll('mobileRefreshTokens');
    if (deviceId) await refresh.deleteMany({ user_id: String(userId), device_id: String(deviceId) });
    else await refresh.deleteMany({ user_id: String(userId) });
  }

  async function issueTokens(user, deviceId, platform, appVersion) {
    const token = tokenManager.issueAccess(user.id, deviceId);
    const refresh_token = tokenManager.issueRefresh(user.id, deviceId);
    await putRefresh(user.id, deviceId, platform, appVersion, refresh_token);
    if (deviceId) await upsertDevice(coll, user.id, { device_id: deviceId, platform, app_version: appVersion }, {});
    return { token, refresh_token };
  }

  // POST /auth/login
  router.post('/auth/login', async (req, res, next) => {
    try {
      const { email, password, device_id, platform, app_version } = req.body || {};
      const emailNorm = String(email || '').trim().toLowerCase();
      if (!emailNorm || !password) return res.status(400).json({ error: 'Email and password are required' });
      const user = await findUserDocByEmail(emailNorm);
      if (!user || !user.password || !(await bcrypt.compare(String(password), user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const { token, refresh_token } = await issueTokens(user, device_id, platform, app_version);
      return res.json({ token, refresh_token, user: mUser(user), expires_in: tokenManager.ACCESS_TTL_SEC });
    } catch (err) {
      return next(err);
    }
  });

  // POST /auth/register — enforces the real-photo policy, mirrors web signup.
  router.post('/auth/register', async (req, res, next) => {
    try {
      if (process.env.REGISTRATION_OPEN === 'false') return res.status(403).json({ error: 'Registration is currently closed' });
      const { email, password, name, username, avatar, device_id, platform, app_version } = req.body || {};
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

      const { token, refresh_token } = await issueTokens(user, device_id, platform, app_version);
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
      const decoded = tokenManager.verifyRefresh(raw);
      if (!decoded) return res.status(401).json({ error: 'Invalid refresh token' });
      const stored = await getRefresh(raw);
      if (!stored) return res.status(401).json({ error: 'Refresh token expired or revoked' });
      const token = tokenManager.issueAccess(decoded.user_id, decoded.device_id);
      return res.json({ token, expires_in: tokenManager.ACCESS_TTL_SEC });
    } catch (err) {
      return next(err);
    }
  });

  // POST /auth/logout — revoke by refresh_token (no auth required) and/or,
  // when a valid access token is present, revoke this user's device tokens.
  router.post('/auth/logout', async (req, res, next) => {
    try {
      const raw = String(req.body?.refresh_token || '');
      if (raw) await delRefreshToken(raw);
      const header = String(req.headers.authorization || '');
      if (header.startsWith('Bearer ')) {
        const decoded = tokenManager.verifyAccess(header.slice(7).trim());
        if (decoded?.userId) await delRefreshForUser(decoded.userId, req.body?.device_id || req.headers['x-device-id']);
      }
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });
};
