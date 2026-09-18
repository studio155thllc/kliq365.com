'use strict';

const express = require('express');
const crypto = require('crypto');

function createAnalyticsRouter(deps) {
  const router = express.Router();
  const { mongo, db, requireAuth, writeLimit, authLimit, metricsInc, sentryCapture } = deps;

  router.post('/track', ...requireAuth, writeLimit, async (req, res, next) => {
    try {
      const { event, resource_id: resourceId, device_id: deviceId, app_version: appVersion } = req.body || {};
      if (!event) return res.status(400).json({ message: 'event required' });
      const doc = {
        id: crypto.randomUUID(),
        event: String(event),
        resource_id: resourceId ? String(resourceId) : null,
        user_id: req.user.id,
        device_id: deviceId || req.mobile?.deviceId,
        app_version: appVersion || req.mobile?.appVersion,
        platform: req.mobile?.platform,
        created_at: new Date().toISOString(),
      };
      const col = await mongo.getCollection('analytics_events');
      if (col) await col.insertOne(doc);
      else {
        db.analyticsEvents = db.analyticsEvents || [];
        db.analyticsEvents.unshift(doc);
      }
      metricsInc('mobile_analytics_events');
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/crash', authLimit, async (req, res, next) => {
    try {
      const {
        error_message: errorMessage,
        stack_trace: stackTrace,
        app_version: appVersion,
        platform,
        device_id: deviceId,
      } = req.body || {};
      const err = new Error(String(errorMessage || 'Mobile crash report'));
      err.stack = String(stackTrace || err.stack);
      sentryCapture(err, {
        source: 'mobile_crash',
        app_version: appVersion,
        platform,
        device_id: deviceId,
      });
      return res.json({ ok: true, captured: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createAnalyticsRouter;
