'use strict';

const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

/**
 * Per-device rate limit keyed on X-Device-ID (falls back to IP).
 */
function createDeviceRateLimit(options = {}) {
  const isProd = process.env.NODE_ENV === 'production';
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000,
    limit: options.limit || Number(process.env.MOBILE_DEVICE_RATE_LIMIT) || (isProd ? 800 : 3000),
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => {
      const deviceId = req.headers['x-device-id'];
      if (deviceId && String(deviceId).trim()) return `device:${String(deviceId).trim()}`;
      return ipKeyGenerator(req.ip);
    },
    handler: (req, res, _next, options) => {
      const resetTime = req.rateLimit?.resetTime;
      let retrySec = Math.ceil((options.windowMs || 900_000) / 1000);
      if (resetTime instanceof Date) {
        retrySec = Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000));
      }
      const retryLabel =
        retrySec >= 120
          ? `${Math.ceil(retrySec / 60)} minutes`
          : `${retrySec} seconds`;
      res.status(429).json({
        error: `Too many requests, try again in ${retryLabel}`,
        retry_after_seconds: retrySec,
      });
    },
  });
}

module.exports = { createDeviceRateLimit };
