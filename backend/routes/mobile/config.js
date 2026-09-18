'use strict';

/** Mobile app configuration (API/WS URLs, feature flags, min version). */
const { versionConfig } = require('./version');

module.exports = function configRoutes(router) {
  // GET /config
  router.get('/config', (req, res) => {
    const base =
      String(process.env.API_URL || process.env.PUBLIC_APP_URL || process.env.APP_ORIGIN || '').replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host')}`;
    const wsBase = String(process.env.WS_URL || '').replace(/\/$/, '') || base.replace(/^http/i, 'ws');
    res.json({
      api_url: base,
      ws_url: wsBase,
      agora_app_id: process.env.AGORA_APP_ID || null,
      features: {
        video_calls: Boolean(process.env.AGORA_APP_ID && process.env.AGORA_APP_CERTIFICATE),
        communities: true,
        marketplace: false,
        search: true,
        messaging: true,
        kliqtube: Boolean(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET),
      },
      version_min: versionConfig(String(req.query.platform || req.headers['x-platform'] || 'ios')).min,
      support_email: process.env.SUPPORT_EMAIL || 'support@kliq365.com',
    });
  });
};
