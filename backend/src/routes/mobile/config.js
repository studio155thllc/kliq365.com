'use strict';

const express = require('express');
const { mobileHeaders, platformVersionConfig } = require('../../utils/mobileHelpers');

function createConfigRouter() {
  const router = express.Router();

  router.get('/', (req, res) => {
    const apiUrl = String(
      process.env.API_URL ||
        process.env.API_PUBLIC_URL ||
        (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : null) ||
        `${req.protocol}://${req.get('host')}`,
    ).replace(/\/$/, '');
    const wsUrl = String(process.env.WS_URL || apiUrl.replace(/^http/, 'ws')).replace(/\/$/, '');
    const platform = String(req.query.platform || mobileHeaders(req).platform || 'ios').toLowerCase();
    const cfg = platformVersionConfig(platform);
    return res.json({
      api_url: apiUrl,
      ws_url: wsUrl,
      socket_path: '/socket.io',
      agora_app_id: process.env.AGORA_APP_ID || null,
      features: {
        video_calls: Boolean(process.env.AGORA_APP_ID),
        communities: process.env.MOBILE_FEATURE_COMMUNITIES !== 'false',
        marketplace: process.env.MOBILE_FEATURE_MARKETPLACE === 'true',
        live_streaming: process.env.MOBILE_FEATURE_LIVE !== 'false',
        messaging: true,
      },
      version_min: cfg.min,
      latest_version: cfg.latest,
    });
  });

  return router;
}

module.exports = createConfigRouter;
