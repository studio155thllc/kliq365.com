'use strict';

const express = require('express');
const deviceRegistry = require('../../utils/deviceRegistry');
const tokenManager = require('../../utils/tokenManager');

function createDeviceRouter(deps) {
  const router = express.Router();
  const { mongo, requireAuth } = deps;

  router.post('/register', ...requireAuth, async (req, res, next) => {
    try {
      const result = await deviceRegistry.registerMobileDevice(mongo, req.user.id, req.body || {});
      if (!result.ok) return res.status(400).json({ message: result.error });
      return res.json({ device_id: result.device_id, registered_at: result.registered_at });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/list', ...requireAuth, async (req, res, next) => {
    try {
      const result = await deviceRegistry.listMobileDevices(mongo, req.user.id);
      return res.json({ devices: result.devices });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/:device_id', ...requireAuth, async (req, res, next) => {
    try {
      const result = await deviceRegistry.updateMobileDevice(mongo, req.user.id, req.params.device_id, req.body || {});
      if (!result.ok) {
        const status = result.error === 'not_found' ? 404 : 400;
        return res.status(status).json({ error: result.error });
      }
      return res.json(result.device);
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:device_id', ...requireAuth, async (req, res, next) => {
    try {
      const result = await deviceRegistry.deleteMobileDevice(mongo, req.user.id, req.params.device_id);
      if (!result.ok) {
        const status = result.error === 'not_found' ? 404 : 400;
        return res.status(status).json({ message: result.error });
      }
      await tokenManager.revokeDeviceTokens(mongo, req.user.id, req.params.device_id);
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createDeviceRouter;
