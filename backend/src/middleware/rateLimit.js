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
    message: { message: 'Too many requests from this device. Try again later.' },
  });
}

module.exports = { createDeviceRateLimit };
