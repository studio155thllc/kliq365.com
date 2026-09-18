'use strict';

const express = require('express');
const { threadIdToUsername } = require('../../utils/mobileHelpers');

function createMessagesRouter(deps) {
  const router = express.Router();
  const { requireAuth, writeLimit, messagesStore, findUserDocByUsername, emitToUser } = deps;

  router.get('/threads', ...requireAuth, async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));
      const all = await messagesStore.listThreads(req.userId, req.user.username, findUserDocByUsername);
      const start = (page - 1) * limit;
      const slice = all.slice(start, start + limit);
      const threads = slice.map((t) => ({
        id: t.id || `thread-${t.username}`,
        recipient: {
          id: t.peer_id || '',
          username: t.username,
          avatar: t.avatar || '',
          name: t.user || t.username,
        },
        last_message: t.lastMessage || '',
        unread_count: Number(t.unread || 0),
        updated_at: t.time,
      }));
      return res.json({ threads, page, limit, total: all.length });
    } catch (err) {
      return next(err);
    }
  });

  async function sendMessageHandler(req, res, next) {
    try {
      const peerUsername = threadIdToUsername(req.params.thread_id);
      const recipient = await findUserDocByUsername(peerUsername);
      if (!recipient) return res.status(404).json({ error: 'User not found' });
      const message = await messagesStore.sendDirectMessage({
        sender: req.user,
        recipient,
        text: req.body?.text || req.body?.message || '',
      });
      emitToUser(recipient.id, 'message:new', message);
      return res.status(201).json({
        message_id: message.id,
        sent_at: message.created_at,
        message,
      });
    } catch (err) {
      return next(err);
    }
  }

  router.get('/threads/:thread_id', ...requireAuth, async (req, res, next) => {
    try {
      const peerUsername = threadIdToUsername(req.params.thread_id);
      const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 50));
      const messages = await messagesStore.listThreadMessages(req.userId, peerUsername, { limit });
      await messagesStore.markThreadRead(req.userId, peerUsername);
      return res.json({ messages });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/threads/:thread_id/send', ...requireAuth, writeLimit, sendMessageHandler);
  router.post('/:thread_id/send', ...requireAuth, writeLimit, sendMessageHandler);

  return router;
}

module.exports = createMessagesRouter;
