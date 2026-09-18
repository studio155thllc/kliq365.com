'use strict';

const express = require('express');
const { buildAgoraRtcToken } = require('../../utils/agoraToken');

function createCallsRouter(deps) {
  const router = express.Router();
  const { mongo, db, requireAuth, authLimit, callsAndPush } = deps;

  router.post('/token', ...requireAuth, authLimit, (req, res, next) => {
    try {
      const payload = buildAgoraRtcToken({
        channel: req.body?.channel || req.query.channel,
        uid: req.body?.uid || req.query.uid,
        role: req.body?.role || req.query.role,
      });
      return res.json(payload);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/incoming', ...requireAuth, async (req, res, next) => {
    try {
      const incoming = await callsAndPush.getIncomingForCallee(req.user.id);
      const mapped = await Promise.all(
        (incoming || []).map(async (call) => {
          let caller = null;
          if (call.callerId) {
            const usersCol = await mongo.getCollection('users');
            caller = usersCol
              ? await usersCol.findOne({ id: call.callerId })
              : db.users.find((u) => u.id === call.callerId);
          }
          return {
            call_id: call.callId,
            channel: call.channelName,
            caller: {
              id: call.callerId,
              username: caller?.username || '',
              avatar: caller?.avatar || '',
              name: call.callerName || caller?.name || caller?.username || 'Someone',
            },
            expires_at: new Date((call.createdAt || Date.now()) + 90_000).toISOString(),
          };
        }),
      );
      return res.json({ incoming: mapped });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createCallsRouter;
