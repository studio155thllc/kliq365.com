'use strict';

/** Mobile device registration + deregistration (push token storage). */
const { upsertDevice } = require('./shared');

module.exports = function deviceRoutes(router, ctx) {
  const { coll, mobileAuth } = ctx;

  // POST /device/register
  router.post('/device/register', mobileAuth, async (req, res, next) => {
    try {
      const doc = await upsertDevice(coll, req.user.id, req.body || {}, req.headers);
      if (!doc) return res.status(400).json({ error: 'device_id required' });
      return res.json({ device_id: doc.device_id, registered_at: doc.registered_at });
    } catch (err) {
      return next(err);
    }
  });

  // GET /device/list — this user's devices (push tokens stripped).
  router.get('/device/list', mobileAuth, async (req, res, next) => {
    try {
      const devices = await coll('mobileDevices');
      const rows = await devices.find({ user_id: String(req.user.id) }).toArray();
      const safe = rows.map(({ fcm_token, apns_token, ...rest }) => rest);
      return res.json({ devices: safe });
    } catch (err) {
      return next(err);
    }
  });

  // PUT /device/:device_id — update device metadata / tokens (upsert).
  router.put('/device/:device_id', mobileAuth, async (req, res, next) => {
    try {
      const body = { ...(req.body || {}), device_id: String(req.params.device_id) };
      const doc = await upsertDevice(coll, req.user.id, body, req.headers);
      if (!doc) return res.status(400).json({ error: 'device_id required' });
      return res.json(doc);
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /device/:device_id
  router.delete('/device/:device_id', mobileAuth, async (req, res, next) => {
    try {
      const devices = await coll('mobileDevices');
      await devices.deleteOne({ device_id: String(req.params.device_id), user_id: String(req.user.id) });
      const refresh = await coll('mobileRefreshTokens');
      await refresh.deleteMany({ user_id: String(req.user.id), device_id: String(req.params.device_id) });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });
};
