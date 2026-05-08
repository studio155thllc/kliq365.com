/**
 * Rate limits — Redis-backed when REDIS_URL works; otherwise memory (fine for single instance).
 */
const { rateLimit } = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');

function makeRedisStore(redisClient, prefix) {
  if (!redisClient) return undefined;
  return new RedisStore({
    prefix: prefix || 'rl:kliq365:',
    sendCommand: (...args) => redisClient.sendCommand(args),
  });
}

function createLimiters(redisClient) {
  const isProd = process.env.NODE_ENV === 'production';
  const windowMs = 15 * 60 * 1000;
  const maxApi = Number(process.env.RATE_LIMIT_API_MAX) || (isProd ? 500 : 3000);
  const maxAuth = Number(process.env.RATE_LIMIT_AUTH_MAX) || (isProd ? 80 : 800);

  const apiStore = makeRedisStore(redisClient, 'rl:kliq365:api:');
  const authStore = makeRedisStore(redisClient, 'rl:kliq365:auth:');

  const apiLimiter = rateLimit({
    windowMs,
    limit: maxApi,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...(apiStore ? { store: apiStore } : {}),
    skip: (req) => {
      const u = String(req.originalUrl || '');
      return (
        u.includes('/api/health') ||
        u.includes('/api/agora/token') ||
        u.includes('/api/calls/incoming')
      );
    },
  });

  const authLimiter = rateLimit({
    windowMs,
    limit: maxAuth,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...(authStore ? { store: authStore } : {}),
  });

  return { apiLimiter, authLimiter };
}

module.exports = { createLimiters };
