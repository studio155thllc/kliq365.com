/**
 * Test script for KLIQ365 backend (backend/server.js).
 * Usage: npm run test:backend
 * Starts the server on port 3001 if not already running, then runs API tests.
 */

import { spawn } from 'child_process';
import http from 'http';

const DEFAULT_PORT = 3001;
const FALLBACK_PORT = Number(process.env.TEST_BACKEND_PORT || 3004);
let BASE = `http://localhost:${DEFAULT_PORT}`;
let PORT = DEFAULT_PORT;

function waitForPort(port, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tryConnect = () => {
      const req = http.get(`http://127.0.0.1:${port}/api/users`, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() > deadline) return reject(new Error('Timeout waiting for server'));
        setTimeout(tryConnect, 200);
      });
    };
    tryConnect();
  });
}

/** True if this process is current server.js (public GET /api/health). Stale servers hit /api/:entity and return 401 without token. */
async function backendIsCurrent(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    if (!res.ok) return false;
    const data = await res.json().catch(() => ({}));
    return data.ok === true && data.follow === true;
  } catch {
    return false;
  }
}

async function request(method, path, body = null, token = null) {
  const url = new URL(path, BASE);
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;
  if (body && method !== 'GET') opts.body = JSON.stringify(body);
  const res = await fetch(url.toString(), opts);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

async function runTests() {
  const results = { passed: 0, failed: 0 };

  function pass(name) {
    results.passed++;
    console.log('  ✅ ' + name);
  }
  function fail(name, detail) {
    results.failed++;
    console.log('  ❌ ' + name + ': ' + detail);
  }

  console.log('\n--- KLIQ365 Backend API Tests ---\n');

  // 1. Public: GET /api/users (no auth)
  try {
    const { ok, status, data } = await request('GET', '/api/users');
    if (ok && Array.isArray(data)) pass('GET /api/users returns array');
    else fail('GET /api/users', 'status=' + status + ' or not array');
  } catch (e) {
    fail('GET /api/users', e.message);
  }

  // 2. POST /api/auth/register
  const testEmail = 'test-' + Date.now() + '@kliq365.test';
  const testPassword = 'TestPass123!';
  let token = null;
  try {
    const { ok, status, data } = await request('POST', '/api/auth/register', {
      email: testEmail,
      password: testPassword,
      name: 'Backend Test User',
      username: 'testuser' + Date.now(),
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
    });
    if (ok && data.token && data.user) {
      token = data.token;
      pass('POST /api/auth/register returns token and user');
    } else {
      fail('POST /api/auth/register', 'status=' + status + ' ' + JSON.stringify(data));
    }
  } catch (e) {
    fail('POST /api/auth/register', e.message);
  }

  // 3. GET /api/auth/me (with token)
  if (token) {
    try {
      const { ok, status, data } = await request('GET', '/api/auth/me', null, token);
      if (ok && data.email === testEmail) pass('GET /api/auth/me returns current user');
      else fail('GET /api/auth/me', 'status=' + status);
    } catch (e) {
      fail('GET /api/auth/me', e.message);
    }
  }

  // 4. POST /api/auth/login
  try {
    const { ok, status, data } = await request('POST', '/api/auth/login', {
      email: testEmail,
      password: testPassword,
    });
    if (ok && data.token) pass('POST /api/auth/login returns token');
    else fail('POST /api/auth/login', 'status=' + status);
  } catch (e) {
    fail('POST /api/auth/login', e.message);
  }

  // 4b. Follow graph (requires token)
  if (token) {
    try {
      const { ok, status, data } = await request('GET', '/api/auth/following', null, token);
      if (ok && Array.isArray(data.following)) pass('GET /api/auth/following returns { following: [] }');
      else fail('GET /api/auth/following', 'status=' + status + ' ' + JSON.stringify(data));
    } catch (e) {
      fail('GET /api/auth/following', e.message);
    }
    try {
      const usersRes = await request('GET', '/api/users');
      const others = Array.isArray(usersRes.data) ? usersRes.data.filter((u) => u.username && u.email !== testEmail) : [];
      const target = others[0];
      if (target?.username) {
        const postF = await request(
          'POST',
          '/api/follow',
          { username: target.username },
          token
        );
        if (postF.ok && postF.data?.following === true) pass('POST /api/follow returns { following: true }');
        else fail('POST /api/follow', 'status=' + postF.status + ' ' + JSON.stringify(postF.data));
        const delF = await request('DELETE', '/api/follow', { username: target.username }, token);
        if (delF.ok && delF.data?.following === false) pass('DELETE /api/follow returns { following: false }');
        else fail('DELETE /api/follow', 'status=' + delF.status + ' ' + JSON.stringify(delF.data));
      } else {
        pass('Follow API (skipped — no other user in /api/users)');
      }
    } catch (e) {
      fail('POST/DELETE /api/follow', e.message);
    }
  }

  // 5. Protected: GET /api/post (with token)
  if (token) {
    try {
      const { ok, status, data } = await request('GET', '/api/post', null, token);
      if (ok && Array.isArray(data)) pass('GET /api/post (auth) returns array');
      else fail('GET /api/post', 'status=' + status);
    } catch (e) {
      fail('GET /api/post', e.message);
    }
  }

  // 6. Unauthorized: GET /api/auth/me without token
  try {
    const { ok, status } = await request('GET', '/api/auth/me');
    if (!ok && status === 401) pass('GET /api/auth/me without token returns 401');
    else fail('GET /api/auth/me no token', 'expected 401 got ' + status);
  } catch (e) {
    fail('GET /api/auth/me no token', e.message);
  }

  console.log('\n--- Summary ---');
  console.log('  Passed: ' + results.passed);
  console.log('  Failed: ' + results.failed);
  console.log('');
  process.exit(results.failed > 0 ? 1 : 0);
}

async function main() {
  let serverChild = null;
  let portUp = false;
  try {
    await waitForPort(DEFAULT_PORT);
    portUp = true;
  } catch (_) {
    /* nothing on 3001 */
  }

  if (portUp && (await backendIsCurrent(DEFAULT_PORT))) {
    PORT = DEFAULT_PORT;
    BASE = `http://localhost:${PORT}`;
    console.log('Backend already running on port ' + PORT);
  } else {
    if (portUp) {
      console.log(
        'Port ' +
          DEFAULT_PORT +
          ' responds but looks like an old server (missing GET /api/health). Starting fresh on port ' +
          FALLBACK_PORT +
          ' ...'
      );
      PORT = FALLBACK_PORT;
    } else {
      console.log('Starting backend on port ' + DEFAULT_PORT + ' ...');
      PORT = DEFAULT_PORT;
    }
    BASE = `http://localhost:${PORT}`;
    serverChild = spawn(process.execPath, ['backend/server.js'], {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PORT: String(PORT) },
    });
    serverChild.stderr?.on('data', (d) => process.stderr.write(d));
    try {
      await waitForPort(PORT);
      console.log('Backend started.\n');
    } catch (e) {
      console.error('Failed to start backend: ' + e.message);
      serverChild.kill();
      process.exit(1);
    }
  }

  try {
    await runTests();
  } finally {
    if (serverChild) {
      serverChild.kill();
      console.log('Backend process stopped.');
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
