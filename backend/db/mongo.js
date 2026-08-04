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

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.MONGODB_DB_NAME || 'kliq365';

let client = null;
let db = null;
/** After one failed connect with MONGODB_URI set, skip repeating full timeouts on every request (dev/tests). */
let connectDisabled = false;

/** Sensible defaults for serverless / Atlas; tune via env if needed. */
const selectionMs =
  Number(process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS) ||
  Number(process.env.MONGODB_CONNECT_TIMEOUT_MS) ||
  8000;

const clientOptions = {
  maxPoolSize: Number(process.env.MONGODB_MAX_POOL_SIZE) || 10,
  /** Fail fast when Atlas is unreachable (avoids hanging `npm run test:backend` for ~30s). */
  serverSelectionTimeoutMS: selectionMs,
  connectTimeoutMS: selectionMs,
};

async function connect() {
  if (!uri) return null;
  if (connectDisabled) return null;
  if (db) return db;
  try {
    client = new MongoClient(uri, clientOptions);
    await client.connect();
    attachDatabasePool(client);
    db = client.db(dbName);
    console.log('✅ MongoDB Atlas connected');
    return db;
  } catch (err) {
    console.warn('MongoDB connection failed:', err.message);
    console.warn('ℹ️  Continuing without MongoDB (in-memory store). Fix MONGODB_URI or network; restart to retry.');
    connectDisabled = true;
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
  if (!uri || connectDisabled) return { ok: false, configured: Boolean(uri && String(uri).trim()) };
  try {
    const database = await connect();
    if (!database) return { ok: false, configured: true };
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

    console.log('✅ MongoDB indexes ensured (posts, users, follows)');
  } catch (err) {
    console.warn('MongoDB ensureIndexes:', err.message);
  }
}

module.exports = { connect, getDb, getClient, getCollection, ensureIndexes, ping };
