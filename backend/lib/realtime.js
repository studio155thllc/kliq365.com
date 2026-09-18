/**
 * Real-time layer for KLIQ365 — Socket.IO over the existing Express/Railway server.
 *
 * Why this exists: messages, notifications, and feed updates were previously fetch-on-load
 * only (no push channel at all). This adds a WebSocket layer that:
 *  - Authenticates the same JWT already used by REST (see authMiddleware in server.js)
 *  - Puts each connected user in a private room `user:<id>` so any server instance can
 *    push to them by id, regardless of which Railway replica they're connected to
 *  - Uses the Redis adapter when REDIS_URL is set, so events fan out correctly across
 *    replicas (required — see railway.toml: "Required for multi-instance: REDIS_URL").
 *    Falls back to single-instance mode with a console warning if Redis isn't configured.
 *
 * Usage from server.js:
 *   const http = require('http');
 *   const { initRealtime, emitToUser } = require('./lib/realtime');
 *   const server = http.createServer(app);
 *   await initRealtime(server, { jwtSecret: JWT_SECRET, mongo });
 *   server.listen(PORT, ...)   // instead of app.listen(...)
 *
 * Then anywhere in server.js after a write (new message, new post, etc.):
 *   emitToUser(recipient.id, 'message:new', message);
 */

const jwt = require('jsonwebtoken');

let io = null;
let redisAdapterActive = false;

/**
 * @param {import('http').Server} httpServer
 * @param {{ jwtSecret: string, corsOrigins?: string[], mongo?: any }} opts
 */
async function initRealtime(httpServer, opts) {
  const { Server } = require('socket.io');
  const { jwtSecret, corsOrigins = [], corsOptions, mongo } = opts;

  io = new Server(httpServer, {
    cors: corsOptions || {
      origin: corsOrigins.length ? corsOrigins : true,
      credentials: true,
    },
    // Keep payloads small; this channel is for events/notifications, not media.
    maxHttpBufferSize: 64 * 1024,
  });

  // Attach Redis pub/sub adapter when Redis is configured, so events reach users
  // connected to a *different* Railway replica than the one that emitted them.
  const redisUrl = process.env.REDIS_URL && String(process.env.REDIS_URL).trim();
  if (redisUrl) {
    try {
      const { createClient } = require('redis');
      const { createAdapter } = require('@socket.io/redis-adapter');
      const connectTimeout = Number(process.env.REDIS_CONNECT_TIMEOUT_MS) || 5000;
      const pubClient = createClient({
        url: redisUrl,
        socket: { connectTimeout },
      });
      const subClient = pubClient.duplicate();
      pubClient.on('error', (err) => console.warn('[realtime redis pub]', err.message));
      subClient.on('error', (err) => console.warn('[realtime redis sub]', err.message));
      await Promise.race([
        Promise.all([pubClient.connect(), subClient.connect()]),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Redis adapter connect timeout after ${connectTimeout}ms`)), connectTimeout + 1000),
        ),
      ]);
      io.adapter(createAdapter(pubClient, subClient));
      redisAdapterActive = true;
      console.log('✅ Realtime: Socket.IO Redis adapter connected (multi-instance safe)');
    } catch (err) {
      console.warn(
        '⚠️  Realtime: Redis adapter failed to attach — falling back to single-instance mode.',
        'Cross-replica events will NOT be delivered until this is fixed:',
        err.message
      );
    }
  } else {
    console.warn(
      '⚠️  Realtime: REDIS_URL not set — Socket.IO running in single-instance mode. ' +
      'Fine for local dev; if Railway is scaled to >1 replica, users on different replicas will not receive each other\'s events.'
    );
  }

  // Auth handshake — same JWT as REST (Authorization: Bearer <token> equivalent via `auth.token`).
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) return next(new Error('unauthorized'));
      const decoded = jwt.verify(token, jwtSecret);
      socket.userId = decoded.userId;
      next();
    } catch (err) {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;
    // Private per-user room — this is the address every emitToUser() call targets.
    socket.join(`user:${userId}`);

    // Optional presence signal — cheap, useful for "online now" indicators later.
    socket.broadcast.emit('presence:online', { userId });

    socket.on('disconnect', () => {
      socket.broadcast.emit('presence:offline', { userId });
    });

    // Typing indicators for DMs — purely ephemeral, no persistence.
    socket.on('typing:start', ({ toUserId } = {}) => {
      if (!toUserId) return;
      io.to(`user:${toUserId}`).emit('typing:start', { fromUserId: userId });
    });
    socket.on('typing:stop', ({ toUserId } = {}) => {
      if (!toUserId) return;
      io.to(`user:${toUserId}`).emit('typing:stop', { fromUserId: userId });
    });
  });

  return io;
}

/** True once the Redis adapter is confirmed attached (useful for /api/health). */
function isRedisAdapterActive() {
  return redisAdapterActive;
}

/** Push an event to one user, on whichever replica they're connected to. No-op if realtime isn't initialized. */
function emitToUser(userId, event, payload) {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit(event, payload);
}

/** Push an event to many users at once (e.g. all followers of a poster). */
function emitToUsers(userIds, event, payload) {
  if (!io || !Array.isArray(userIds) || !userIds.length) return;
  const rooms = userIds.map((id) => `user:${id}`);
  io.to(rooms).emit(event, payload);
}

/** Broadcast to everyone connected (use sparingly — e.g. rare platform-wide announcements). */
function emitToAll(event, payload) {
  if (!io) return;
  io.emit(event, payload);
}

module.exports = {
  initRealtime,
  isRedisAdapterActive,
  emitToUser,
  emitToUsers,
  emitToAll,
};
