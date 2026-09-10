'use strict';

/**
 * Production launch migration (MongoDB).
 *
 * This is the Mongo equivalent of the reference production-launch.sql. Mongo is
 * schemaless, so there are no tables/constraints to create — instead this:
 *   1. Ensures the collection indexes the app relies on.
 *   2. Audits the real-profile-photo policy: finds accounts whose avatar isn't a
 *      real uploaded https URL (missing, http, or a generated/placeholder avatar)
 *      and, with --fix, clears them so those users are prompted to upload a real
 *      photo. Enforcement for new writes lives in the app (register + profile).
 *
 * Usage (on the API host, where MONGODB_URI is set):
 *   npm run migrate              # dry-run report
 *   npm run migrate -- --fix     # also clear non-compliant avatars
 *   npm run migrate -- --reindex # backfill existing posts + users into Typesense
 */
const mongo = require('../db/mongo');
const { isRealPhotoUrl } = require('../lib/photo');
const typesense = require('../lib/typesense');

/**
 * Pure audit: split users into compliant vs. needs-a-real-photo.
 * @param {Array<{id?:string,email?:string,avatar?:string}>} users
 */
function auditUsers(users) {
  const nonCompliant = [];
  for (const u of users) {
    if (!isRealPhotoUrl(u.avatar)) {
      nonCompliant.push({ id: u.id, email: u.email || null, avatar: u.avatar || null });
    }
  }
  return {
    total: users.length,
    compliant: users.length - nonCompliant.length,
    nonCompliant,
  };
}

/** Backfill existing posts + users into Typesense so old content is searchable. */
async function reindexTypesense() {
  if (!typesense.enabled()) {
    console.log('[migrate] --reindex: Typesense is not configured (set TYPESENSE_HOST + TYPESENSE_API_KEY). Skipping.');
    return;
  }
  await typesense.ensureCollections();
  const [postsCol, usersCol] = await Promise.all([
    mongo.getCollection('posts'),
    mongo.getCollection('users'),
  ]);
  let posts = 0;
  let users = 0;
  if (postsCol) {
    const rows = await postsCol.find({}).toArray();
    for (const p of rows) {
      await typesense.indexPost(p);
      posts += 1;
    }
  }
  if (usersCol) {
    const rows = await usersCol.find({}).toArray();
    for (const u of rows) {
      await typesense.indexUser(u);
      users += 1;
    }
  }
  console.log(`[migrate] --reindex: indexed ${posts} post(s) and ${users} user(s) into Typesense.`);
}

async function main() {
  const fix = process.argv.includes('--fix');
  const reindex = process.argv.includes('--reindex');

  if (!process.env.MONGODB_URI || !String(process.env.MONGODB_URI).trim()) {
    console.error('[migrate] MONGODB_URI is not set — refusing to run against a non-existent database.');
    console.error('[migrate] Set MONGODB_URI (Railway → Variables) and re-run: npm run migrate');
    process.exit(1);
  }

  await mongo.connect();
  await mongo.ensureIndexes();
  console.log('[migrate] collection indexes ensured');

  const usersCol = await mongo.getCollection('users');
  if (!usersCol) {
    console.error('[migrate] users collection unavailable — is MONGODB_URI correct?');
    process.exit(1);
  }

  const users = await usersCol
    .find({})
    .project({ id: 1, email: 1, avatar: 1, _id: 0 })
    .toArray();
  const report = auditUsers(users);

  console.log(
    `[migrate] users=${report.total}  real-photo=${report.compliant}  need-a-real-photo=${report.nonCompliant.length}`,
  );
  for (const u of report.nonCompliant) {
    console.log(`  · ${u.email || u.id} — avatar: ${u.avatar || '(none)'}`);
  }

  if (report.nonCompliant.length && fix) {
    const ids = report.nonCompliant.map((u) => u.id).filter(Boolean);
    const result = await usersCol.updateMany({ id: { $in: ids } }, { $set: { avatar: null } });
    console.log(
      `[migrate] --fix: cleared ${result.modifiedCount} non-compliant avatar(s); those users must upload a real photo.`,
    );
  } else if (report.nonCompliant.length) {
    console.log('[migrate] dry-run only. Backfill real photos for these accounts, or re-run with --fix to clear them.');
  } else {
    console.log('[migrate] all accounts already carry a real uploaded photo. ✓');
  }

  if (reindex) {
    await reindexTypesense();
  }

  try {
    await mongo.getClient()?.close();
  } catch (_) {
    /* ignore */
  }
  console.log('[migrate] done');
  process.exit(0);
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[migrate] failed:', err);
    process.exit(1);
  });
}

module.exports = { auditUsers };
