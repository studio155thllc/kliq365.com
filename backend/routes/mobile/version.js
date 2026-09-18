'use strict';

/** App version / update checking for the app stores. */

function cmpVersion(a, b) {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function versionConfig(platform) {
  const p = platform === 'android' ? 'ANDROID' : 'IOS';
  return {
    latest: process.env[`MOBILE_${p}_LATEST`] || process.env.MOBILE_LATEST_VERSION || '1.0.0',
    min: process.env[`MOBILE_${p}_MIN`] || process.env.MOBILE_MIN_VERSION || '1.0.0',
    url:
      process.env[`MOBILE_${p}_URL`] ||
      (platform === 'android'
        ? 'https://play.google.com/store/apps/details?id=com.kliq365.app'
        : 'https://apps.apple.com/app/kliq365'),
    changelog: process.env.MOBILE_CHANGELOG || 'Improvements and bug fixes.',
  };
}

module.exports = function versionRoutes(router) {
  // GET /app/version
  router.get('/app/version', (req, res) => {
    const platform = String(req.query.platform || req.headers['x-platform'] || 'ios');
    const current = String(req.query.current_version || req.headers['x-app-version'] || '0.0.0');
    const cfg = versionConfig(platform);
    res.json({
      latest_version: cfg.latest,
      update_required: cmpVersion(current, cfg.min) < 0,
      update_url: cfg.url,
      changelog: cfg.changelog,
    });
  });

  // GET /app/update-required
  router.get('/app/update-required', (req, res) => {
    const platform = String(req.query.platform || req.headers['x-platform'] || 'ios');
    const current = String(req.query.current_version || req.headers['x-app-version'] || '0.0.0');
    const required = cmpVersion(current, versionConfig(platform).min) < 0;
    res.json({ required, force_update: required });
  });
};

module.exports.versionConfig = versionConfig;
module.exports.cmpVersion = cmpVersion;
