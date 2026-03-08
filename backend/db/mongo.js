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

async function connect() {
  if (!uri) return null;
  if (db) return db;
  try {
    client = new MongoClient(uri);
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

module.exports = { connect, getDb, getCollection };
