/**
 * Integration checks for MongoDB Atlas + Vercel Blob (same env as backend / Vercel).
 * Usage: npm run test:integrations
 *
 * Env:
 *   MONGODB_URI, MONGODB_DB_NAME — from backend/.env (required for Mongo section)
 *   BLOB_READ_WRITE_TOKEN — Vercel Blob (required for Blob section)
 *   INTEGRATION_MONGO_CONCURRENCY (default 25) — parallel server pings
 *   INTEGRATION_BLOB_PARALLEL (default 8) — concurrent small uploads then delete
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '..', 'backend', '.env'), override: true });

const MONGO_CONCURRENCY = Math.max(1, parseInt(process.env.INTEGRATION_MONGO_CONCURRENCY || '25', 10));
const BLOB_PARALLEL = Math.max(1, Math.min(20, parseInt(process.env.INTEGRATION_BLOB_PARALLEL || '8', 10)));

let mongoPassed = false;
let blobPassed = false;
let mongoSkipped = false;
let blobSkipped = false;

async function testMongo() {
  const uri = process.env.MONGODB_URI && String(process.env.MONGODB_URI).trim();
  if (!uri) {
    mongoSkipped = true;
    console.log('\n⚠️  MongoDB: skipped (MONGODB_URI not set)\n');
    return;
  }

  const mongo = require('../backend/db/mongo.js');
  const db = await mongo.connect();
  if (!db) {
    throw new Error('MongoDB connect() returned null');
  }

  const t0 = Date.now();
  await Promise.all(
    Array.from({ length: MONGO_CONCURRENCY }, () => db.admin().command({ ping: 1 }))
  );
  const ms = Date.now() - t0;
  console.log(`  ✅ MongoDB: ${MONGO_CONCURRENCY} concurrent pings in ${ms}ms`);

  const col = db.collection('__kliq_integration_test');
  const id = `probe-${Date.now()}`;
  await col.insertOne({ _id: id, at: new Date().toISOString() });
  const read = await col.findOne({ _id: id });
  if (!read) throw new Error('MongoDB read-after-write failed');
  await col.deleteOne({ _id: id });
  console.log('  ✅ MongoDB: write → read → delete (integration collection)');

  mongoPassed = true;
}

async function testBlob() {
  const token = process.env.BLOB_READ_WRITE_TOKEN && String(process.env.BLOB_READ_WRITE_TOKEN).trim();
  if (!token) {
    blobSkipped = true;
    console.log('\n⚠️  Vercel Blob: skipped (BLOB_READ_WRITE_TOKEN not set)');
    console.log('   Add token from Vercel → Project → Storage → Blob → connect to project.\n');
    return;
  }

  const { put, del } = require('@vercel/blob');
  const buf = Buffer.from(`kliq365-integration-${Date.now()}`);
  const base = `kliq365-integration/${Date.now()}`;

  const t0 = Date.now();
  const uploaded = await Promise.all(
    Array.from({ length: BLOB_PARALLEL }, (_, i) =>
      put(`${base}-${i}.txt`, buf, {
        access: 'public',
        contentType: 'text/plain',
        addRandomSuffix: true,
      })
    )
  );

  for (const b of uploaded) {
    if (!b.url || !b.url.startsWith('http')) {
      throw new Error('Blob put() returned invalid url');
    }
  }

  await Promise.all(uploaded.map((b) => del(b.url)));
  const ms = Date.now() - t0;
  console.log(`  ✅ Vercel Blob: ${BLOB_PARALLEL} concurrent put + delete in ${ms}ms`);

  blobPassed = true;
}

(async () => {
  console.log('\n--- KLIQ365 integration (Mongo + Blob) ---\n');

  try {
    await testMongo();
  } catch (e) {
    console.error('  ❌ MongoDB:', e.message);
    process.exit(1);
  }

  try {
    await testBlob();
  } catch (e) {
    console.error('  ❌ Vercel Blob:', e.message);
    process.exit(1);
  }

  console.log('\n--- Summary ---');
  if (mongoPassed) console.log('  MongoDB Atlas: OK');
  if (mongoSkipped) console.log('  MongoDB Atlas: skipped');
  if (blobPassed) console.log('  Vercel Blob: OK');
  if (blobSkipped) console.log('  Vercel Blob: skipped (optional for local dev)');

  if (mongoSkipped && blobSkipped) {
    console.log('\n❌ Nothing to test: set MONGODB_URI and/or BLOB_READ_WRITE_TOKEN in backend/.env or .env\n');
    process.exit(1);
  }

  console.log('');
  process.exit(0);
})();
