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
    console.log('✅ Redis connected (distributed rate limits + feed/users response cache)');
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

async function ping() {
  const r = getRedis();
  if (!r) {
    return {
      ok: false,
      configured: Boolean(process.env.REDIS_URL && String(process.env.REDIS_URL).trim()),
    };
  }
  try {
    const pong = await r.ping();
    return { ok: pong === 'PONG', configured: true };
  } catch (err) {
    return { ok: false, configured: true, error: err?.message || String(err) };
  }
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
const FEED_GEN_KEY = 'kliq365:feed:gen';

async function invalidateUsersListCache() {
  const r = getRedis();
  if (!r) return;
  try {
    await r.del(USERS_LIST_CACHE_KEY);
  } catch (_) {
    /* ignore */
  }
}

/** Bump feed generation so prior page keys become unreachable (TTL cleans them up). */
async function invalidateFeedCache() {
  const r = getRedis();
  if (!r) return;
  try {
    await r.incr(FEED_GEN_KEY);
  } catch (_) {
    /* ignore */
  }
}

async function getFeedCacheGen() {
  const r = getRedis();
  if (!r) return '0';
  try {
    const v = await r.get(FEED_GEN_KEY);
    return v != null ? String(v) : '0';
  } catch {
    return '0';
  }
}

function feedPageCacheKey(gen, limit, cursor) {
  const c = cursor ? String(cursor) : 'head';
  return `kliq365:http:api:posts:g${gen}:l${limit}:c${c}`;
}

/**
 * Feed page TTL. Default 15s when Redis is connected so first-page reads scale.
 * Set API_FEED_CACHE_TTL_SEC=0 to disable.
 */
function feedCacheTtlSec() {
  if (process.env.API_FEED_CACHE_TTL_SEC != null && String(process.env.API_FEED_CACHE_TTL_SEC).trim() !== '') {
    return Math.max(0, Number(process.env.API_FEED_CACHE_TTL_SEC) || 0);
  }
  return getRedis() ? 15 : 0;
}

module.exports = {
  connectRedis,
  getRedis,
  ping,
  cacheGet,
  cacheSet,
  invalidateUsersListCache,
  invalidateFeedCache,
  getFeedCacheGen,
  feedPageCacheKey,
  feedCacheTtlSec,
  USERS_LIST_CACHE_KEY,
  FEED_GEN_KEY,
};
