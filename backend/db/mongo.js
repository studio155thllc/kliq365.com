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

async function getCollection(name) {
  const database = await connect();
  return database ? database.collection(name) : null;
}

/**
 * Create indexes for collections used in hot paths (safe to call on every startup).
 */
async function ensureIndexes() {
  if (!uri) return;
  try {
    const database = await connect();
    if (!database) return;
    const posts = database.collection('posts');
    await posts.createIndex({ created_at: -1 });
    const follows = database.collection('follows');
    await follows.createIndex({ follower_id: 1, followee_username: 1 }, { unique: true });
  } catch (err) {
    console.warn('MongoDB ensureIndexes:', err.message);
  }
}

module.exports = { connect, getDb, getCollection, ensureIndexes };
