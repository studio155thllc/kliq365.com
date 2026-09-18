'use strict';

/** Mobile analytics: event tracking + crash reporting (to GlitchTip/Sentry). */
const { nowIso, genId } = require('./shared');

module.exports = function analyticsRoutes(router, ctx) {
  const { coll, sentryCapture } = ctx;

  // POST /analytics/track
  router.post('/analytics/track', async (req, res, next) => {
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
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  // POST /analytics/crash — forwards to GlitchTip/Sentry when configured.
  router.post('/analytics/crash', async (req, res, next) => {
    try {
      const b = req.body || {};
      const err = new Error(String(b.error_message || 'Mobile crash'));
      if (b.stack_trace) err.stack = String(b.stack_trace);
      const reported = typeof sentryCapture === 'function'
        ? sentryCapture(err, { source: 'mobile', platform: b.platform, app_version: b.app_version, device_id: b.device_id })
        : false;
      return res.json({ ok: true, reported: !!reported });
    } catch (e) {
      return next(e);
    }
  });
};
