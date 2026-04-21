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

/** Sensible defaults for serverless / Atlas; tune via env if needed. */
const clientOptions = {
  maxPoolSize: Number(process.env.MONGODB_MAX_POOL_SIZE) || 10,
};

async function connect() {
  if (!uri) return null;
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
