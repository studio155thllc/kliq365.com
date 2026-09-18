'use strict';

const express = require('express');
const { compareSemver, platformVersionConfig } = require('../../utils/mobileHelpers');

function createVersionRouter() {
  const router = express.Router();

  router.get('/version', (req, res) => {
    const platform = String(req.query.platform || 'ios').toLowerCase();
    const current = String(req.query.current_version || '0.0.0');
    const cfg = platformVersionConfig(platform);
    const updateRequired = compareSemver(current, cfg.min) < 0;
    const updateAvailable = compareSemver(current, cfg.latest) < 0;
    return res.json({
      latest_version: cfg.latest,
      current_version: req.query.current_version || null,
      update_available: updateAvailable,
      update_required: updateRequired,
      update_url: cfg.updateUrl,
      changelog: cfg.changelog,
    });
  });

  router.get('/latest', (req, res) => {
    const platform = String(req.query.platform || 'ios').toLowerCase();
    if (platform !== 'ios' && platform !== 'android') {
      return res.status(400).json({ error: 'Invalid platform' });
    }
    const cfg = platformVersionConfig(platform);
    return res.json({
      latest: cfg.latest,
      update_required: cfg.min,
      store_url: cfg.updateUrl,
    });
  });

  router.get('/update-required', (req, res) => {
    const platform = String(req.query.platform || 'ios').toLowerCase();
    const current = String(req.query.current_version || '0.0.0');
    const cfg = platformVersionConfig(platform);
    const belowMin = compareSemver(current, cfg.min) < 0;
    return res.json({
      required: belowMin,
      force_update: belowMin,
      min_version: cfg.min,
      latest_version: cfg.latest,
      update_url: cfg.updateUrl,
    });
  });

  return router;
}

module.exports = createVersionRouter;
