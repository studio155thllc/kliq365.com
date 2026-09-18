'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const tokenManager = require('../../utils/tokenManager');
const { mobileHeaders } = require('../../utils/mobileHelpers');
const deviceRegistry = require('../../utils/deviceRegistry');
const typesenseClient = require('../../utils/typesenseClient');

function createAuthRouter(deps) {
  const router = express.Router();
  const {
    mongo,
    db,
    jwt,
    jwtSecret,
    authLimit,
    requireAuth,
    findUserDocByEmail,
    validatePasswordStrength,
    invalidateUsersListCache,
  } = deps;

  async function authenticateUser(email, password) {
    const emailNorm = String(email || '').trim().toLowerCase();
    if (!emailNorm || !password) return null;
    const user = await findUserDocByEmail(emailNorm);
    if (!user || !(await bcrypt.compare(password, user.password))) return null;
    return user;
  }

  router.post('/login', authLimit, async (req, res, next) => {
    try {
      const { email, password, device_id: deviceId, app_version: appVersion, platform } = req.body || {};
      const user = await authenticateUser(email, password);
      if (!user) return res.status(401).json({ message: 'Invalid credentials' });

      const headers = mobileHeaders(req);
      const refreshToken = tokenManager.createRefreshToken();
      await tokenManager.storeRefreshToken(mongo, {
        userId: user.id,
        deviceId: deviceId || headers.deviceId || 'unknown',
        refreshToken,
        platform: platform || headers.platform,
        appVersion: appVersion || headers.appVersion,
      });

      const token = tokenManager.issueAccessToken(jwt, jwtSecret, user.id);
      return res.json({
        token,
        refresh_token: refreshToken,
        user: tokenManager.sanitizeUser(user),
        expires_in: tokenManager.ACCESS_EXPIRES_SEC,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/register', authLimit, async (req, res, next) => {
    try {
      if (process.env.REGISTRATION_OPEN === 'false') {
        return res.status(403).json({ message: 'Registration is currently closed' });
      }

      const { email, password, name, username, avatar, device_id: deviceId, platform, app_version: appVersion } =
        req.body || {};
      const emailNorm = String(email || '').trim().toLowerCase();
      if (!emailNorm || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      const passwordCheck = validatePasswordStrength(password);
      if (!passwordCheck.ok) return res.status(400).json({ message: passwordCheck.message });

      const existing = await findUserDocByEmail(emailNorm);
      if (existing) return res.status(400).json({ message: 'Email already in use' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const baseUsername =
        String(username || emailNorm.split('@')[0] || 'user')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 32) || `user${Date.now()}`;
      const baseName = String(name || baseUsername).trim().slice(0, 80) || baseUsername;

      const user = {
        id: Date.now().toString(),
        email: emailNorm,
        password: hashedPassword,
        name: baseName,
        username: baseUsername,
        full_name: baseName,
        bio: '',
        avatar: avatar || null,
        created_at: new Date().toISOString(),
      };

      const usersCol = await mongo.getCollection('users');
      if (usersCol) await usersCol.insertOne(user);
      if (!db.users.find((u) => u.email === user.email)) db.users.push({ ...user });

      void typesenseClient.indexUser(user);
      await invalidateUsersListCache();

      const headers = mobileHeaders(req);
      const refreshToken = tokenManager.createRefreshToken();
      await tokenManager.storeRefreshToken(mongo, {
        userId: user.id,
        deviceId: deviceId || headers.deviceId || 'unknown',
        refreshToken,
        platform: platform || headers.platform,
        appVersion: appVersion || headers.appVersion,
      });

      const token = tokenManager.issueAccessToken(jwt, jwtSecret, user.id);
      return res.status(201).json({
        token,
        refresh_token: refreshToken,
        user: tokenManager.sanitizeUser(user),
        expires_in: tokenManager.ACCESS_EXPIRES_SEC,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/refresh', authLimit, async (req, res, next) => {
    try {
      const refreshToken = String(req.body?.refresh_token || '').trim();
      if (!refreshToken) return res.status(400).json({ message: 'refresh_token required' });

      const row = await tokenManager.findRefreshToken(mongo, refreshToken);
      if (!row) return res.status(401).json({ message: 'Invalid refresh token' });

      const usersCol = await mongo.getCollection('users');
      let user = null;
      if (usersCol) user = await usersCol.findOne({ id: row.user_id });
      else user = db.users.find((u) => u.id === row.user_id) || null;
      if (!user) return res.status(401).json({ message: 'User not found' });

      const token = tokenManager.issueAccessToken(jwt, jwtSecret, user.id);
      return res.json({ token, expires_in: tokenManager.ACCESS_EXPIRES_SEC });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/logout', ...requireAuth, async (req, res, next) => {
    try {
      const deviceId = String(req.body?.device_id || req.mobile?.deviceId || '').trim();
      const refreshToken = String(req.body?.refresh_token || '').trim();
      if (refreshToken) await tokenManager.revokeRefreshToken(mongo, refreshToken);
      if (deviceId) {
        await tokenManager.revokeDeviceTokens(mongo, req.user.id, deviceId);
        await deviceRegistry.deleteMobileDevice(mongo, req.user.id, deviceId);
      }
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createAuthRouter;
