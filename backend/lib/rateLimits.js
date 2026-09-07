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
  const maxWrite = Number(process.env.RATE_LIMIT_WRITE_MAX) || (isProd ? 120 : 800);
  const maxUpload = Number(process.env.RATE_LIMIT_UPLOAD_MAX) || (isProd ? 40 : 200);

  const apiStore = makeRedisStore(redisClient, 'rl:kliq365:api:');
  const authStore = makeRedisStore(redisClient, 'rl:kliq365:auth:');
  const writeStore = makeRedisStore(redisClient, 'rl:kliq365:write:');
  const uploadStore = makeRedisStore(redisClient, 'rl:kliq365:upload:');

  const apiLimiter = rateLimit({
    windowMs,
    limit: maxApi,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...(apiStore ? { store: apiStore } : {}),
    skip: (req) => {
      const u = String(req.originalUrl || '');
      return u.includes('/api/health') || u.includes('/api/calls/incoming');
    },
  });

  const authLimiter = rateLimit({
    windowMs,
    limit: maxAuth,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...(authStore ? { store: authStore } : {}),
  });

  const writeLimiter = rateLimit({
    windowMs,
    limit: maxWrite,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...(writeStore ? { store: writeStore } : {}),
  });

  const uploadLimiter = rateLimit({
    windowMs,
    limit: maxUpload,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...(uploadStore ? { store: uploadStore } : {}),
  });

  return { apiLimiter, authLimiter, writeLimiter, uploadLimiter };
}

module.exports = { createLimiters };
