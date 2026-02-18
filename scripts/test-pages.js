#!/usr/bin/env node
/**
 * Page availability test - verifies all routes return 200 from the dev server.
 * Run: npm run dev (in one terminal), then node scripts/test-pages.js
 * Or against preview: npm run preview && node scripts/test-pages.js
 */
const BASE = process.env.TEST_BASE || 'http://localhost:3001';

const ROUTES = [
  '/',
  '/login',
  '/register',
  '/profile',
  '/discover',
  '/reels',
  '/live',
  '/messages',
  '/notifications',
  '/groups',
  '/marketplace',
  '/gaming',
  '/jobs',
  '/events',
  '/saved',
  '/user/studio155th',
  '/admin/export',
  '/admin/agents',
];

async function testRoute(url) {
  try {
    const res = await fetch(url, { redirect: 'follow' });
    return { url, ok: res.ok, status: res.status };
  } catch (err) {
    return { url, ok: false, status: 0, error: err.message };
  }
}

async function main() {
  console.log(`\nTesting pages at ${BASE}\n`);
  let passed = 0;
  let failed = 0;

  for (const path of ROUTES) {
    const url = `${BASE}${path}`;
    const result = await testRoute(url);
    const status = result.ok ? '✓' : '✗';
    if (result.ok) passed++;
    else failed++;
    const statusText = result.status || result.error || 'error';
    console.log(`  ${status} ${path.padEnd(25)} ${statusText}`);
  }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
