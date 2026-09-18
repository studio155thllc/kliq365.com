'use strict';

const express = require('express');

/**
 * FCM/APNs push token management (aliases shared push registry).
 */
function createNotificationsRouter(deps) {
  const router = express.Router();
  const { requireAuth, callsAndPush } = deps;

  router.post('/register', ...requireAuth, async (req, res, next) => {
    try {
      const { token, platform, fcm_token: fcmToken, apns_token: apnsToken } = req.body || {};
      const pushToken = token || fcmToken || apnsToken;
      const plat = String(platform || req.mobile?.platform || 'android').toLowerCase();
      const result = await callsAndPush.registerPushToken(req.user.id, pushToken, plat);
      if (!result.ok) return res.status(400).json({ message: 'Invalid token' });
      return res.json({ ok: true, platform: plat });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/register', ...requireAuth, async (req, res, next) => {
    try {
      const token = req.body?.token || req.query?.token;
      await callsAndPush.removePushToken(req.user.id, token);
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createNotificationsRouter;
