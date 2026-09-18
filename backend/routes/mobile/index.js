'use strict';

/**
 * Mobile API composition root. Builds the shared utils/middleware, mounts every
 * mobile route module on a dedicated Express router, and attaches a scoped
 * catch-all error handler. Mounted at /api/mobile by the main server.
 */
const express = require('express');

const { createTokenManager } = require('../../utils/tokenManager');
const agoraToken = require('../../utils/agoraToken');
const typesenseClient = require('../../utils/typesenseClient');
const { createMobileAuth } = require('../../middleware/mobileAuth');
const { createRateLimit } = require('../../middleware/rateLimit');
const { createErrorHandler } = require('../../middleware/errorHandler');
const { createStore } = require('./shared');

const authRoutes = require('./auth');
const deviceRoutes = require('./device');
const notificationsRoutes = require('./notifications');
const feedRoutes = require('./feed');
const searchRoutes = require('./search');
const messagesRoutes = require('./messages');
const callsRoutes = require('./calls');
const versionRoutes = require('./version');
const analyticsRoutes = require('./analytics');
const configRoutes = require('./config');

function registerMobileRoutes(app, deps) {
  const tokenManager = createTokenManager({ JWT_SECRET: deps.JWT_SECRET });
  const coll = createStore({ mongo: deps.mongo, db: deps.db });
  const mobileAuth = createMobileAuth({ tokenManager, findUserDocById: deps.findUserDocById });

  const ctx = {
    ...deps,
    coll,
    tokenManager,
    agoraToken,
    typesenseClient,
    mobileAuth,
  };

  const router = express.Router();

  // Per-device rate limiting across the whole mobile surface.
  router.use(
    createRateLimit({
      windowMs: Number(process.env.MOBILE_RATE_WINDOW_MS) || 60_000,
      max: Number(process.env.MOBILE_RATE_MAX) || 300,
    }),
  );

  authRoutes(router, ctx);
  deviceRoutes(router, ctx);
  notificationsRoutes(router, ctx);
  feedRoutes(router, ctx);
  searchRoutes(router, ctx);
  messagesRoutes(router, ctx);
  callsRoutes(router, ctx);
  versionRoutes(router, ctx);
  analyticsRoutes(router, ctx);
  configRoutes(router, ctx);

  // Scoped catch-all → GlitchTip/Sentry.
  router.use(createErrorHandler({ sentryCapture: deps.sentryCapture }));

  app.use('/api/mobile', router);
}

module.exports = { registerMobileRoutes };
