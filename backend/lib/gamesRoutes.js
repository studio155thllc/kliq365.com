/**
 * /api/games/* — catalog, sessions, daily puzzle
 */
const express = require('express');
const { GAMES, getGameBySlug } = require('./gamesCatalog');
const gamesStore = require('./gamesStore');

function registerGamesRoutes(app, authMiddleware) {
  const router = express.Router();

  router.get('/catalog', (_req, res) => {
    res.json({ games: GAMES });
  });

  router.get('/daily/puzzle', (_req, res) => {
    const puzzle = gamesStore.getDailyPuzzle();
    res.json({
      id: puzzle.id,
      day: puzzle.day,
      prompt: puzzle.prompt,
      hint: puzzle.hint,
    });
  });

  router.get('/sessions', authMiddleware, (req, res) => {
    const gameSlug = req.query.gameSlug || req.query.slug;
    const status = req.query.status;
    const rows = gamesStore.listSessions({
      gameSlug: gameSlug ? String(gameSlug).toLowerCase() : undefined,
      userId: req.user.id,
      status: status ? String(status) : undefined,
    });
    res.json({ sessions: rows });
  });

  router.get('/sessions/invite/:code', authMiddleware, (req, res) => {
    const session = gamesStore.findByInvite(req.params.code);
    if (!session) return res.status(404).json({ message: 'Invite not found' });
    res.json({ session });
  });

  router.get('/sessions/:id', authMiddleware, (req, res) => {
    const session = gamesStore.getSession(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    res.json({ session });
  });

  router.post('/sessions', authMiddleware, (req, res) => {
    try {
      const gameSlug = req.body?.gameSlug || req.body?.slug;
      if (!gameSlug) return res.status(400).json({ message: 'gameSlug is required' });
      const session = gamesStore.createSession(req.user, gameSlug, req.body?.config || {});
      res.status(201).json({ session });
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  router.post('/sessions/:id/join', authMiddleware, (req, res) => {
    try {
      const session = gamesStore.joinSession(req.user, req.params.id, req.body?.inviteCode);
      res.json({ session });
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  router.patch('/sessions/:id', authMiddleware, (req, res) => {
    try {
      const session = gamesStore.updateSession(req.user, req.params.id, req.body || {});
      res.json({ session });
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  router.post('/sessions/:id/action', authMiddleware, (req, res) => {
    try {
      const { action, payload } = req.body || {};
      if (!action) return res.status(400).json({ message: 'action is required' });
      const result = gamesStore.applyAction(req.user, req.params.id, action, payload);
      res.json(result);
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  router.get('/catalog/:slug', (req, res) => {
    const game = getGameBySlug(req.params.slug);
    if (!game) return res.status(404).json({ message: 'Game not found' });
    res.json({ game });
  });

  app.use('/api/games', router);
}

module.exports = { registerGamesRoutes };
