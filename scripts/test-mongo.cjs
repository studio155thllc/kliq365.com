/**
 * Verify MongoDB Atlas / self-hosted URI without starting Express.
 * Usage: npm run test:mongo
 * Requires MONGODB_URI in backend/.env or repo root .env (same rules as server.js).
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '..', 'backend', '.env'), override: true });

const mongo = require('../backend/db/mongo.js');

(async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri || !String(uri).trim()) {
    console.error('');
    console.error('❌ MONGODB_URI is not set.');
    console.error('   1. Copy backend/.env.example → backend/.env');
    console.error('   2. Paste your Atlas connection string from: MongoDB Atlas → Connect → Drivers');
    console.error('   3. Run: npm run test:mongo');
    console.error('');
    process.exit(1);
  }

  try {
    const db = await mongo.connect();
    if (!db) {
      console.error('❌ MongoDB connect() returned null. Check URI and Atlas Network Access (IP allowlist).');
      process.exit(1);
    }
    const name = process.env.MONGODB_DB_NAME || 'kliq365';
    const ping = await db.admin().command({ ping: 1 });
    if (ping.ok !== 1) {
      console.error('❌ Ping failed:', ping);
      process.exit(1);
    }
    const cols = await db.listCollections().toArray();
    console.log('');
    console.log('✅ MongoDB connected');
    console.log('   Database:', name);
    console.log('   Collections:', cols.length ? cols.map((c) => c.name).join(', ') : '(none yet)');
    console.log('');
    process.exit(0);
  } catch (e) {
    console.error('');
    console.error('❌ MongoDB connection error:', e.message);
    console.error('   • URL-encode special characters in the password inside MONGODB_URI');
    console.error('   • Atlas → Network Access: allow your IP or 0.0.0.0/0 for testing');
    console.error('');
    process.exit(1);
  }
})();
