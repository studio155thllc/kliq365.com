/**
 * Optional Redis — caching + shared rate-limit state across Node instances.
 * If REDIS_URL is unset or connection fails, the app runs without Redis (in-memory limits + no HTTP cache).
 */
const { createClient } = require('redis');

let client = null;
let ready = false;

async function connectRedis() {
  const url = process.env.REDIS_URL && String(process.env.REDIS_URL).trim();
  if (!url) {
    console.log('ℹ️  REDIS_URL not set — using in-memory rate limits; HTTP response cache disabled');
    return null;
  }
  try {
    client = createClient({
      url,
      socket: {
        connectTimeout: Number(process.env.REDIS_CONNECT_TIMEOUT_MS) || 5000,
      },
    });
    client.on('error', (err) => console.warn('Redis:', err.message));
    await client.connect();
    ready = true;
    console.log('✅ Redis connected (distributed rate limits + optional response cache)');
    return client;
  } catch (err) {
    console.warn('⚠️  Redis unavailable:', err.message, '— falling back to in-memory rate limits');
    client = null;
    ready = false;
    return null;
  }
}

function getRedis() {
  return ready ? client : null;
}

async function cacheGet(key) {
  const r = getRedis();
  if (!r) return null;
  try {
    return await r.get(key);
  } catch {
    return null;
  }
}

async function cacheSet(key, value, ttlSec) {
  const r = getRedis();
  if (!r || ttlSec <= 0) return;
  try {
    await r.setEx(key, Math.min(Math.floor(ttlSec), 86400), value);
  } catch (_) {
    /* ignore cache write errors */
  }
}

const USERS_LIST_CACHE_KEY = 'kliq365:http:api:users:v1';

async function invalidateUsersListCache() {
  const r = getRedis();
  if (!r) return;
  try {
    await r.del(USERS_LIST_CACHE_KEY);
  } catch (_) {
    /* ignore */
  }
}

module.exports = {
  connectRedis,
  getRedis,
  cacheGet,
  cacheSet,
  invalidateUsersListCache,
  USERS_LIST_CACHE_KEY,
};
