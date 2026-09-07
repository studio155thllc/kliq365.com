/**
 * Game sessions: poker tables, puzzle runs, squad lobbies (Fortnite / Valorant / Minecraft).
 */
const crypto = require('crypto');
const { getGameBySlug } = require('./gamesCatalog');

/** @type {Map<string, object>} */
const sessions = new Map();

function newId() {
  return crypto.randomUUID?.() || `gs_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function inviteCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

function playerEntry(user) {
  return {
    userId: user.id,
    username: user.username || user.email?.split('@')[0] || 'player',
    name: user.name || user.full_name || user.username,
    platformId: '',
    joinedAt: new Date().toISOString(),
  };
}

function serializeSession(session) {
  return { ...session, players: [...(session.players || [])] };
}

function listSessions({ gameSlug, userId, status } = {}) {
  let rows = [...sessions.values()];
  if (gameSlug) rows = rows.filter((s) => s.gameSlug === gameSlug);
  if (status) rows = rows.filter((s) => s.status === status);
  if (userId) {
    rows = rows.filter(
      (s) =>
        s.hostUserId === userId ||
        (s.players || []).some((p) => p.userId === userId)
    );
  }
  return rows.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)).map(serializeSession);
}

function getSession(id) {
  const s = sessions.get(id);
  return s ? serializeSession(s) : null;
}

function findByInvite(code) {
  const c = String(code || '').trim().toUpperCase();
  if (!c) return null;
  for (const s of sessions.values()) {
    if (s.inviteCode === c && s.status !== 'closed') return serializeSession(s);
  }
  return null;
}

function createSession(user, gameSlug, config = {}) {
  const game = getGameBySlug(gameSlug);
  if (!game) {
    const err = new Error('Unknown game');
    err.status = 404;
    throw err;
  }
  if (game.slug === 'chess') {
    const err = new Error('Use /api/chessGames for chess');
    err.status = 400;
    throw err;
  }

  const now = new Date().toISOString();
  const id = newId();
  const session = {
    id,
    gameId: game.id,
    gameSlug: game.slug,
    gameName: game.name,
    mode: game.mode,
    hostUserId: user.id,
    hostUsername: user.username,
    status: game.mode === 'solo' ? 'active' : 'open',
    inviteCode: inviteCode(),
    players: [playerEntry(user)],
    state: {},
    config: { ...config },
    platform: game.platform || null,
    roomCode: config.roomCode || '',
    created_at: now,
    updated_at: now,
  };

  if (game.mode === 'table') {
    session.state = { phase: 'waiting', pot: 0, communityCards: [], seats: [{ seat: 0, userId: user.id, stack: 1000 }] };
  }
  if (game.mode === 'squad') {
    session.state = { voiceNote: '', ready: [user.id] };
  }
  if (game.mode === 'solo') {
    session.state = { puzzleId: null, solved: false, attempts: 0 };
  }

  sessions.set(id, session);
  return serializeSession(session);
}

function joinSession(user, sessionId, code) {
  const session = sessions.get(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.status = 404;
    throw err;
  }
  if (session.status === 'closed') {
    const err = new Error('Session is closed');
    err.status = 400;
    throw err;
  }
  if (code && session.inviteCode !== String(code).trim().toUpperCase()) {
    const err = new Error('Invalid invite code');
    err.status = 403;
    throw err;
  }
  const already = (session.players || []).some((p) => p.userId === user.id);
  if (!already) {
    session.players.push(playerEntry(user));
  }
  session.updated_at = new Date().toISOString();
  return serializeSession(session);
}

function updateSession(user, sessionId, patch) {
  const session = sessions.get(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.status = 404;
    throw err;
  }
  const isMember = (session.players || []).some((p) => p.userId === user.id);
  if (!isMember) {
    const err = new Error('Not in this session');
    err.status = 403;
    throw err;
  }

  if (patch.roomCode !== undefined && session.hostUserId === user.id) {
    session.roomCode = String(patch.roomCode || '').slice(0, 64);
  }
  if (patch.status !== undefined && session.hostUserId === user.id) {
    const allowed = ['open', 'active', 'closed'];
    if (allowed.includes(patch.status)) session.status = patch.status;
  }
  if (patch.platformId !== undefined) {
    const p = session.players.find((x) => x.userId === user.id);
    if (p) p.platformId = String(patch.platformId || '').slice(0, 64);
  }
  session.updated_at = new Date().toISOString();
  return serializeSession(session);
}

function applyAction(user, sessionId, action, payload = {}) {
  const session = sessions.get(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.status = 404;
    throw err;
  }
  const isMember = (session.players || []).some((p) => p.userId === user.id);
  if (!isMember) {
    const err = new Error('Not in this session');
    err.status = 403;
    throw err;
  }

  const a = String(action || '').toLowerCase();

  if (a === 'ready') {
    const ready = new Set(session.state?.ready || []);
    ready.add(user.id);
    session.state = { ...session.state, ready: [...ready] };
  } else if (a === 'deal' && session.mode === 'table' && session.hostUserId === user.id) {
    session.state = {
      ...session.state,
      phase: 'preflop',
      pot: 20,
      communityCards: ['??', '??', '??', '??', '??'],
    };
    session.status = 'active';
  } else if (a === 'fold' || a === 'call' || a === 'raise') {
    session.state = { ...session.state, lastAction: { userId: user.id, action: a, at: new Date().toISOString() } };
  } else if (a === 'submit_puzzle') {
    const answer = String(payload.answer || '').trim();
    const puzzle = getDailyPuzzle();
    const correct = answer.toLowerCase() === puzzle.answer.toLowerCase();
    session.state = {
      ...session.state,
      puzzleId: puzzle.id,
      solved: correct,
      attempts: (session.state.attempts || 0) + 1,
      lastAnswer: answer,
    };
    session.updated_at = new Date().toISOString();
    return { session: serializeSession(session), correct, puzzle: { id: puzzle.id, prompt: puzzle.prompt } };
  } else {
    const err = new Error(`Unknown action: ${action}`);
    err.status = 400;
    throw err;
  }

  session.updated_at = new Date().toISOString();
  return { session: serializeSession(session) };
}

/** Deterministic daily puzzle from UTC date. */
function getDailyPuzzle() {
  const day = new Date().toISOString().slice(0, 10);
  const seed = day.split('-').reduce((a, n) => a + Number(n), 0);
  const puzzles = [
    { prompt: 'I speak without a mouth and hear without ears. What am I?', answer: 'echo' },
    { prompt: 'What has keys but no locks?', answer: 'piano' },
    { prompt: 'What gets wetter the more it dries?', answer: 'towel' },
    { prompt: 'Unscramble: KLIQ365 — how many letters?', answer: '7' },
    { prompt: 'If you have me, you want to share me. If you share me, you no longer have me. What am I?', answer: 'secret' },
  ];
  const pick = puzzles[seed % puzzles.length];
  return { id: `puzzle-${day}`, day, prompt: pick.prompt, hint: 'One word answer' };
}

module.exports = {
  listSessions,
  getSession,
  findByInvite,
  createSession,
  joinSession,
  updateSession,
  applyAction,
  getDailyPuzzle,
};
