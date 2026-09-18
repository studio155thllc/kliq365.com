'use strict';

/** Mobile messaging: thread list, history, send (realtime via /socket.io). */
const { nowIso } = require('./shared');

module.exports = function messagesRoutes(router, ctx) {
  const { mobileAuth, messagesStore, findUserDocByUsername, findUserDocById } = ctx;

  // Resolve a thread id that may be a username or a user id → peer user doc.
  async function resolvePeer(threadId) {
    const raw = String(threadId || '').replace(/^@/, '');
    if (!raw) return null;
    return (await findUserDocByUsername(raw)) || (await findUserDocById(raw)) || null;
  }

  // GET /messages/threads
  router.get('/messages/threads', mobileAuth, async (req, res, next) => {
    try {
      const threads = await messagesStore.listThreads(req.userId, req.user.username, findUserDocByUsername);
      const out = await Promise.all(
        threads.map(async (t) => {
          const peer = await findUserDocByUsername(t.username);
          return {
            id: t.username,
            thread_id: t.username,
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

  // GET /messages/threads/:thread_id — message history (marks thread read).
  router.get('/messages/threads/:thread_id', mobileAuth, async (req, res, next) => {
    try {
      const peer = await resolvePeer(req.params.thread_id);
      if (!peer) return res.status(404).json({ error: 'Thread not found' });
      const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 50));
      const messages = await messagesStore.listThreadMessages(req.user.id, peer.username, { limit });
      try { await messagesStore.markThreadRead(req.user.id, peer.username); } catch (_) { /* ignore */ }
      return res.json({ messages });
    } catch (err) {
      return next(err);
    }
  });

  // Send handler shared by both /messages/:thread_id/send and
  // /messages/threads/:thread_id/send. thread_id === username or user id.
  const sendHandler = async (req, res, next) => {
    try {
      const text = String(req.body?.text || '').trim();
      if (!text) return res.status(400).json({ error: 'text required' });
      const peer = await resolvePeer(req.params.thread_id);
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
  };

  router.post('/messages/:thread_id/send', mobileAuth, sendHandler);
  router.post('/messages/threads/:thread_id/send', mobileAuth, sendHandler);
};
