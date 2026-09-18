'use strict';

/** Mobile messaging: thread list + send (realtime delivery via /socket.io). */
const { nowIso } = require('./shared');

module.exports = function messagesRoutes(router, ctx) {
  const { mobileAuth, messagesStore, findUserDocByUsername } = ctx;

  // GET /messages/threads
  router.get('/messages/threads', mobileAuth, async (req, res, next) => {
    try {
      const threads = await messagesStore.listThreads(req.userId, req.user.username, findUserDocByUsername);
      const out = await Promise.all(
        threads.map(async (t) => {
          const peer = await findUserDocByUsername(t.username);
          return {
            id: t.username,
            recipient: { username: t.username, avatar: peer?.avatar || t.avatar || null },
            last_message: t.lastMessage || '',
            unread_count: Number(t.unread || 0),
            updated_at: t.time || nowIso(),
          };
        }),
      );
      return res.json({ threads: out });
    } catch (err) {
      return next(err);
    }
  });

  // POST /messages/:thread_id/send  (thread_id === peer username)
  router.post('/messages/:thread_id/send', mobileAuth, async (req, res, next) => {
    try {
      const peerUsername = String(req.params.thread_id || '').replace(/^@/, '');
      const text = String(req.body?.text || '').trim();
      if (!text) return res.status(400).json({ error: 'text required' });
      const peer = await findUserDocByUsername(peerUsername);
      if (!peer) return res.status(404).json({ error: 'Recipient not found' });
      const doc = await messagesStore.sendDirectMessage({
        sender: { id: req.user.id, username: req.user.username },
        recipient: { id: peer.id, username: peer.username },
        text,
      });
      return res.json({ message_id: doc.id, sent_at: doc.created_at });
    } catch (err) {
      return res.status(err.status || 500).json({ error: err.message });
    }
  });
};
