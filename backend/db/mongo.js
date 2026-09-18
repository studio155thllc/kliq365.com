/**
 * MongoDB Atlas connection for KLIQ365 backend.
 * When MONGODB_URI is set, the server uses Atlas instead of in-memory storage.
 * Set MONGODB_URI in .env (e.g. from MongoDB Atlas Connect → Drivers → Node.js).
 * On Vercel, uses @vercel/functions attachDatabasePool for serverless connection pooling.
 */
const { MongoClient } = require('mongodb');
let attachDatabasePool;
try {
  attachDatabasePool = require('@vercel/functions').attachDatabasePool;
} catch {
  attachDatabasePool = () => {};
}

/** Lazily loaded — no-op if @sentry/node isn't installed or SENTRY_DSN isn't set. */
function captureFallback(message, extra) {
  if (process.env.NODE_ENV !== 'production') return;
  try {
    const Sentry = require('@sentry/node');
    Sentry.captureMessage(message, { level: 'error', extra });
  } catch {
    /* @sentry/node not installed */
  }
}

/** Throttle so a persistent Atlas outage pages once per window, not once per request. */
let lastFallbackAlertAt = 0;
const FALLBACK_ALERT_THROTTLE_MS = 5 * 60_000;
function alertOnFallback(reason, detail) {
  const now = Date.now();
  if (now - lastFallbackAlertAt < FALLBACK_ALERT_THROTTLE_MS) return;
  lastFallbackAlertAt = now;
  console.error('🚨 MongoDB fallback to in-memory store:', reason, detail || '');
  captureFallback(`MongoDB fallback to in-memory store: ${reason}`, { detail });
}

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.MONGODB_DB_NAME || 'kliq365';

let client = null;
let db = null;
/** After a failed connect, skip retries until `connectRetryAfter` (avoids hammering bad DNS). */
let connectDisabled = false;
let connectRetryAfter = 0;
const CONNECT_RETRY_MS = Number(process.env.MONGODB_RETRY_MS) || 60_000;

/** Sensible defaults for serverless / Atlas; tune via env if needed. */
const selectionMs =
  Number(process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS) ||
  Number(process.env.MONGODB_CONNECT_TIMEOUT_MS) ||
  8000;

const clientOptions = {
  maxPoolSize: Number(process.env.MONGODB_MAX_POOL_SIZE) || 25,
  minPoolSize: Number(process.env.MONGODB_MIN_POOL_SIZE) || 0,
  /** Fail fast when Atlas is unreachable (avoids hanging `npm run test:backend` for ~30s). */
  serverSelectionTimeoutMS: selectionMs,
  connectTimeoutMS: selectionMs,
};

async function connect() {
  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      alertOnFallback('MONGODB_URI not set', 'production process started with no MONGODB_URI env var');
    }
    return null;
  }
  if (db) return db;
  if (connectDisabled) {
    if (Date.now() < connectRetryAfter) return null;
    connectDisabled = false;
  }
  try {
    client = new MongoClient(uri, clientOptions);
    await client.connect();
    attachDatabasePool(client);
    db = client.db(dbName);
    connectDisabled = false;
    connectRetryAfter = 0;
    console.log('✅ MongoDB Atlas connected');
    return db;
  } catch (err) {
    const msg = err?.message || String(err);
    console.warn('MongoDB connection failed:', msg);
    if (/ENOTFOUND|querySrv|ECONNREFUSED|ETIMEDOUT/i.test(msg)) {
      console.warn(
        'ℹ️  Atlas DNS/network unreachable. Check MONGODB_URI, Atlas Network Access (IP allowlist), and DNS. Retrying in',
        Math.round(CONNECT_RETRY_MS / 1000),
        's. Using in-memory store until then.',
      );
    } else {
      console.warn('ℹ️  Continuing without MongoDB (in-memory store). Fix MONGODB_URI; auto-retry scheduled.');
    }
    alertOnFallback('connect() threw', msg);
    connectDisabled = true;
    connectRetryAfter = Date.now() + CONNECT_RETRY_MS;
    try {
      await client?.close();
    } catch (_) {
      /* ignore */
    }
    client = null;
    return null;
  }
}

function getDb() {
  return db;
}

function getClient() {
  return client;
}

async function getCollection(name) {
  const database = await connect();
  return database ? database.collection(name) : null;
}

/** Lightweight ping for /api/health (false if URI unset or unreachable). */
async function ping() {
  const configured = Boolean(uri && String(uri).trim());
  if (!configured) return { ok: false, configured: false };
  if (connectDisabled && Date.now() < connectRetryAfter) {
    return {
      ok: false,
      configured: true,
      error: 'connect deferred (previous failure)',
      retry_in_ms: Math.max(0, connectRetryAfter - Date.now()),
    };
  }
  try {
    const database = await connect();
    if (!database) return { ok: false, configured: true, error: 'connect returned null' };
    await database.command({ ping: 1 });
    return { ok: true, configured: true };
  } catch (err) {
    return { ok: false, configured: true, error: err?.message || String(err) };
  }
}

/**
 * Create indexes for collections used in hot paths (safe to call on every startup).
 * Feed, profile, and follow lookups stay O(log n) as volume grows.
 */
async function ensureIndexes() {
  if (!uri) return;
  try {
    const database = await connect();
    if (!database) return;

    const posts = database.collection('posts');
    await posts.createIndex({ created_at: -1 }, { name: 'posts_created_at_desc' });
    await posts.createIndex({ author_id: 1, created_at: -1 }, { name: 'posts_author_created' });
    await posts.createIndex({ author_username: 1, created_at: -1 }, { name: 'posts_author_username_created' });
    await posts.createIndex({ id: 1 }, { name: 'posts_id', unique: true, sparse: true });

    const users = database.collection('users');
    await users.createIndex({ email: 1 }, { name: 'users_email', unique: true, sparse: true });
    await users.createIndex({ username: 1 }, { name: 'users_username', unique: true, sparse: true });
    await users.createIndex({ id: 1 }, { name: 'users_id', unique: true, sparse: true });

    const follows = database.collection('follows');
    await follows.createIndex(
      { follower_id: 1, followee_username: 1 },
      { name: 'follows_pair', unique: true }
    );
    await follows.createIndex({ followee_username: 1 }, { name: 'follows_followee' });
    await follows.createIndex({ follower_id: 1 }, { name: 'follows_follower' });

    const resets = database.collection('password_resets');
    await resets.createIndex({ tokenHash: 1 }, { name: 'password_resets_token', unique: true, sparse: true });
    await resets.createIndex({ email: 1, usedAt: 1 }, { name: 'password_resets_email_used' });
    await resets.createIndex(
      { expiresAt: 1 },
      { name: 'password_resets_ttl', expireAfterSeconds: 0 }
    );

    const messages = database.collection('messages');
    await messages.createIndex({ id: 1 }, { name: 'messages_id', unique: true, sparse: true });
    await messages.createIndex({ pair_key: 1, created_at: -1 }, { name: 'messages_pair_created' });
    await messages.createIndex(
      { recipient_id: 1, read_at: 1, created_at: -1 },
      { name: 'messages_inbox' }
    );
    await messages.createIndex(
      { sender_id: 1, recipient_username: 1, created_at: -1 },
      { name: 'messages_outbox' }
    );

    const refreshTokens = database.collection('refresh_tokens');
    await refreshTokens.createIndex({ token_hash: 1 }, { name: 'refresh_tokens_hash', unique: true, sparse: true });
    await refreshTokens.createIndex({ user_id: 1, device_id: 1 }, { name: 'refresh_tokens_user_device' });
    await refreshTokens.createIndex({ expires_at: 1 }, { name: 'refresh_tokens_ttl', expireAfterSeconds: 0 });

    const mobileDevices = database.collection('mobile_devices');
    await mobileDevices.createIndex({ device_id: 1 }, { name: 'mobile_devices_id', unique: true, sparse: true });
    await mobileDevices.createIndex({ user_id: 1 }, { name: 'mobile_devices_user' });

    const analyticsEvents = database.collection('analytics_events');
    await analyticsEvents.createIndex({ created_at: -1 }, { name: 'analytics_events_created' });
    await analyticsEvents.createIndex({ user_id: 1, created_at: -1 }, { name: 'analytics_events_user_created' });

    console.log('✅ MongoDB indexes ensured (posts, users, follows, password_resets, messages, mobile)');
  } catch (err) {
    console.warn('MongoDB ensureIndexes:', err.message);
  }
}

module.exports = { connect, getDb, getClient, getCollection, ensureIndexes, ping, alertOnFallback };
