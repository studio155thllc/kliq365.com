'use strict';

const express = require('express');
const { createMobileAuth } = require('../../middleware/mobileAuth');
const { createDeviceRateLimit } = require('../../middleware/rateLimit');
const { createMobileErrorHandler } = require('../../middleware/errorHandler');

const createAuthRouter = require('./auth');
const createDeviceRouter = require('./device');
const createNotificationsRouter = require('./notifications');
const createFeedRouter = require('./feed');
const createSearchRouter = require('./search');
const createMessagesRouter = require('./messages');
const createCallsRouter = require('./calls');
const createVersionRouter = require('./version');
const createAnalyticsRouter = require('./analytics');
const createConfigRouter = require('./config');

function registerMobileRoutes(app, deps) {
  const { attachMobileContext, requireAuth } = createMobileAuth(deps);
  const mobileDeps = { ...deps, attachMobileContext, requireAuth };
  const deviceRateLimit = createDeviceRateLimit();
  const errorHandler = createMobileErrorHandler(deps);

  const api = express.Router();
  api.use(deviceRateLimit);
  api.use(attachMobileContext);

  api.use('/auth', createAuthRouter(mobileDeps));
  api.use('/device', createDeviceRouter(mobileDeps));
  api.use('/notifications', createNotificationsRouter(mobileDeps));
  api.use('/posts', createFeedRouter(mobileDeps));
  api.use('/search', createSearchRouter(mobileDeps));
  api.use('/messages', createMessagesRouter(mobileDeps));
  api.use('/calls', createCallsRouter(mobileDeps));
  api.use('/app', createVersionRouter());
  api.use('/analytics', createAnalyticsRouter(mobileDeps));
  api.use('/config', createConfigRouter());

  api.use(errorHandler);
  app.use('/api/mobile', api);
}

module.exports = { registerMobileRoutes };
