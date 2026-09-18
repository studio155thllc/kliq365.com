'use strict';

const express = require('express');
const { buildAgoraRtcToken } = require('../../utils/agoraToken');

function createCallsRouter(deps) {
  const router = express.Router();
  const { mongo, db, requireAuth, authLimit, callsAndPush, emitToUser } = deps;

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

  async function mapIncomingCalls(incoming) {
    return Promise.all(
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
  }

  router.get('/incoming', ...requireAuth, async (req, res, next) => {
    try {
      const incoming = await callsAndPush.getIncomingForCallee(req.user.id);
      const mapped = await mapIncomingCalls(incoming);
      return res.json({ incoming: mapped });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/incoming', ...requireAuth, authLimit, async (req, res, next) => {
    try {
      const { callee_id: calleeId, channel } = req.body || {};
      if (!calleeId) return res.status(400).json({ error: 'Missing required field: callee_id' });

      const usersCol = await mongo.getCollection('users');
      const callee = usersCol
        ? await usersCol.findOne({ id: String(calleeId) })
        : db.users.find((u) => u.id === String(calleeId));
      if (!callee) return res.status(404).json({ error: 'User not found' });
      if (callee.id === req.user.id) return res.status(400).json({ error: 'Cannot call yourself' });

      const callerName = req.user.name || req.user.full_name || req.user.username || 'Someone';
      const invite = await callsAndPush.createInvite({
        callerId: req.user.id,
        callerName,
        calleeId: callee.id,
        channelName: channel,
      });

      const caller = usersCol
        ? await usersCol.findOne({ id: req.user.id })
        : db.users.find((u) => u.id === req.user.id);

      if (emitToUser) {
        emitToUser(callee.id, 'call:incoming', {
          call_id: invite.callId,
          caller: {
            id: req.user.id,
            username: caller?.username || req.user.username || '',
            avatar: caller?.avatar || '',
            name: callerName,
          },
          channel: invite.channelName,
          expires_at: new Date(invite.createdAt + 90_000).toISOString(),
        });
      }

      void callsAndPush.notifyIncomingCall(callee.id, {
        callerName,
        channelName: invite.channelName,
        callId: invite.callId,
      });

      return res.json({ call_id: invite.callId });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createCallsRouter;
