'use strict';

/** Mobile push-notification token management (FCM / APNs). */
const { nowIso } = require('./shared');

module.exports = function notificationsRoutes(router, ctx) {
  const { coll, mobileAuth } = ctx;

  // POST /notifications/token — update the push token for a registered device.
  router.post('/notifications/token', mobileAuth, async (req, res, next) => {
    try {
      const deviceId = String(req.body?.device_id || req.headers['x-device-id'] || '').trim();
      if (!deviceId) return res.status(400).json({ error: 'device_id required' });
      const { fcm_token = null, apns_token = null } = req.body || {};
      if (!fcm_token && !apns_token) return res.status(400).json({ error: 'fcm_token or apns_token required' });

      const devices = await coll('mobileDevices');
      const existing = await devices.findOne({ device_id: deviceId, user_id: String(req.user.id) });
      const patch = { fcm_token, apns_token, token_updated_at: nowIso() };
      if (existing) {
        await devices.updateOne({ device_id: deviceId, user_id: String(req.user.id) }, { $set: patch });
      } else {
        await devices.insertOne({
          device_id: deviceId,
          user_id: String(req.user.id),
          platform: req.headers['x-platform'] || null,
          app_version: req.headers['x-app-version'] || null,
          registered_at: nowIso(),
          ...patch,
        });
      }
      return res.json({ ok: true, device_id: deviceId, token_updated_at: patch.token_updated_at });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /notifications/token/:device_id — clear push tokens (opt out).
  router.delete('/notifications/token/:device_id', mobileAuth, async (req, res, next) => {
    try {
      const devices = await coll('mobileDevices');
      await devices.updateOne(
        { device_id: String(req.params.device_id), user_id: String(req.user.id) },
        { $set: { fcm_token: null, apns_token: null, token_updated_at: nowIso() } },
      );
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });
};
