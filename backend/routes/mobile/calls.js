'use strict';

/** Mobile calls: Agora RTC token issuance + incoming-call polling. */
module.exports = function callsRoutes(router, ctx) {
  const { mobileAuth, agoraToken, callsAndPush, findUserDocById, tokenManager } = ctx;

  // POST /calls/token
  router.post('/calls/token', mobileAuth, async (req, res, next) => {
    try {
      const result = agoraToken.build({
        channel: req.body?.channel,
        uid: req.body?.uid,
        role: req.body?.role,
        ttl: tokenManager.ACCESS_TTL_SEC,
      });
      return res.json(result);
    } catch (err) {
      if (err.status === 503) return res.status(503).json({ error: err.message });
      return next(err);
    }
  });

  // POST /calls/incoming
  router.post('/calls/incoming', mobileAuth, async (req, res, next) => {
    try {
      let incoming = [];
      try { incoming = (await callsAndPush.getIncomingForCallee(req.user.id)) || []; } catch (_) { incoming = []; }
      const first = incoming[0];
      if (!first) return res.json({ incoming: [] });
      const caller = first.callerId ? await findUserDocById(first.callerId) : null;
      return res.json({
        call_id: first.callId || first.call_id || null,
        caller: caller ? { username: caller.username, avatar: caller.avatar || null } : (first.caller || null),
        expires_at: first.expiresAt || first.expires_at || null,
        incoming,
      });
    } catch (err) {
      return next(err);
    }
  });
};
