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

function waitForPort(port, timeoutMs = 45000) {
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

  // 0. CORS preflight (mobile headers + Vercel preview origin)
  try {
    const preflight = await fetch(`${BASE}/api/mobile/config?platform=ios`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://kliq365inc-preview.vercel.app',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization,x-device-id,x-app-version,x-platform,content-type',
      },
    });
    const allowOrigin = preflight.headers.get('access-control-allow-origin');
    const allowHeaders = (preflight.headers.get('access-control-allow-headers') || '').toLowerCase();
    if (
      preflight.status === 204 &&
      allowOrigin &&
      allowHeaders.includes('x-device-id') &&
      allowHeaders.includes('x-app-version') &&
      allowHeaders.includes('x-platform')
    ) {
      pass('OPTIONS /api/mobile/config allows preview origin + mobile headers');
    } else {
      fail(
        'CORS preflight',
        `status=${preflight.status} allow-origin=${allowOrigin} allow-headers=${allowHeaders}`,
      );
    }
  } catch (e) {
    fail('CORS preflight', e.message);
  }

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

  // 4c. Call signaling + push registry (same auth token user A)
  const calleeUsername = 'calleetest' + Date.now();
  let tokenB = null;
  try {
    const emailB = 'callee-' + Date.now() + '@kliq365.test';
    const regB = await request('POST', '/api/auth/register', {
      email: emailB,
      password: testPassword,
      name: 'Callee Test',
      username: calleeUsername,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
    });
    if (regB.ok && regB.data.token) {
      tokenB = regB.data.token;
      pass('POST /api/auth/register (user B for calls)');
    } else {
      fail('POST register user B', 'status=' + regB.status);
    }
  } catch (e) {
    fail('POST register user B', e.message);
  }

  if (token && tokenB) {
    try {
      const push = await request(
        'POST',
        '/api/push/register',
        { token: 'fake-device-token-' + Date.now(), platform: 'android' },
        tokenB
      );
      if (push.ok && push.data.ok) pass('POST /api/push/register');
      else fail('POST /api/push/register', 'status=' + push.status + ' ' + JSON.stringify(push.data));
    } catch (e) {
      fail('POST /api/push/register', e.message);
    }
    try {
      const inv = await request(
        'POST',
        '/api/calls/invite',
        { calleeUsername },
        token
      );
      if (inv.ok && inv.data.callId && inv.data.channelName)
        pass('POST /api/calls/invite returns callId + channelName');
      else fail('POST /api/calls/invite', 'status=' + inv.status + ' ' + JSON.stringify(inv.data));
    } catch (e) {
      fail('POST /api/calls/invite', e.message);
    }
    try {
      const inc = await request('GET', '/api/calls/incoming', null, tokenB);
      if (
        inc.ok &&
        Array.isArray(inc.data.incoming) &&
        inc.data.incoming.length >= 1 &&
        inc.data.incoming[0].callId
      ) {
        pass('GET /api/calls/incoming lists ringing call');
      } else fail('GET /api/calls/incoming', 'status=' + inc.status + ' ' + JSON.stringify(inc.data));
    } catch (e) {
      fail('GET /api/calls/incoming', e.message);
    }
    try {
      const callId = (
        await request('GET', '/api/calls/incoming', null, tokenB)
      ).data.incoming[0].callId;
      const acc = await request('POST', `/api/calls/${callId}/accept`, {}, tokenB);
      if (acc.ok && acc.data.channelName) pass('POST /api/calls/:callId/accept');
      else fail('POST accept call', 'status=' + acc.status);
    } catch (e) {
      fail('POST accept call', e.message);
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
  // Mobile API
  let mobileToken = null;
  let mobileRefresh = null;
  const deviceId = 'test-device-' + Date.now();
  const mobileRegisterEmail = 'mobile-' + Date.now() + '@kliq365.test';
  try {
    const regMobile = await request('POST', '/api/mobile/auth/register', {
      email: mobileRegisterEmail,
      password: testPassword,
      name: 'Mobile Register Test',
      username: 'mobuser' + Date.now(),
      device_id: deviceId,
      app_version: '1.0.0',
      platform: 'android',
    });
    if (regMobile.ok && regMobile.data.token && regMobile.data.refresh_token) {
      pass('POST /api/mobile/auth/register returns token pair');
    } else {
      fail('POST /api/mobile/auth/register', 'status=' + regMobile.status + ' ' + JSON.stringify(regMobile.data));
    }
  } catch (e) {
    fail('POST /api/mobile/auth/register', e.message);
  }

  try {
    const { ok, status, data } = await request('POST', '/api/mobile/auth/login', {
      email: testEmail,
      password: testPassword,
      device_id: deviceId,
      app_version: '1.0.0',
      platform: 'android',
    });
    if (ok && data.token && data.refresh_token && data.expires_in === 3600) {
      mobileToken = data.token;
      mobileRefresh = data.refresh_token;
      pass('POST /api/mobile/auth/login returns token pair');
    } else fail('POST /api/mobile/auth/login', 'status=' + status + ' ' + JSON.stringify(data));
  } catch (e) {
    fail('POST /api/mobile/auth/login', e.message);
  }

  if (mobileRefresh) {
    try {
      const { ok, status, data } = await request('POST', '/api/mobile/auth/refresh', {
        refresh_token: mobileRefresh,
      });
      if (ok && data.token && data.expires_in) pass('POST /api/mobile/auth/refresh');
      else fail('POST /api/mobile/auth/refresh', 'status=' + status);
    } catch (e) {
      fail('POST /api/mobile/auth/refresh', e.message);
    }
  }

  if (mobileToken) {
    const mobileHeaders = {
      Authorization: 'Bearer ' + mobileToken,
      'X-Device-ID': deviceId,
      'X-App-Version': '1.0.0',
      'X-Platform': 'android',
    };
    async function mobileRequest(method, path, body = null) {
      const url = new URL(path, BASE);
      const opts = { method, headers: { ...mobileHeaders, 'Content-Type': 'application/json' } };
      if (body && method !== 'GET') opts.body = JSON.stringify(body);
      const res = await fetch(url.toString(), opts);
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    }

    try {
      const cfg = await mobileRequest('GET', '/api/mobile/config?platform=android');
      if (cfg.ok && cfg.data.api_url && cfg.data.features) pass('GET /api/mobile/config');
      else fail('GET /api/mobile/config', 'status=' + cfg.status);
    } catch (e) {
      fail('GET /api/mobile/config', e.message);
    }

    try {
      const ver = await mobileRequest('GET', '/api/mobile/app/version?platform=android&current_version=1.0.0');
      if (ver.ok && ver.data.latest_version) pass('GET /api/mobile/app/version');
      else fail('GET /api/mobile/app/version', 'status=' + ver.status);
    } catch (e) {
      fail('GET /api/mobile/app/version', e.message);
    }

    try {
      const dev = await mobileRequest('POST', '/api/mobile/device/register', {
        device_id: deviceId,
        platform: 'android',
        os_version: '14',
        app_version: '1.0.0',
        fcm_token: 'fake-fcm-' + Date.now(),
      });
      if (dev.ok && dev.data.device_id) pass('POST /api/mobile/device/register');
      else fail('POST /api/mobile/device/register', 'status=' + dev.status);
    } catch (e) {
      fail('POST /api/mobile/device/register', e.message);
    }

    try {
      const feed = await mobileRequest('GET', '/api/mobile/posts?page=1&limit=5');
      if (feed.ok && Array.isArray(feed.data.posts)) pass('GET /api/mobile/posts');
      else fail('GET /api/mobile/posts', 'status=' + feed.status);
    } catch (e) {
      fail('GET /api/mobile/posts', e.message);
    }

    try {
      const threads = await mobileRequest('GET', '/api/mobile/messages/threads?page=1');
      if (threads.ok && Array.isArray(threads.data.threads)) pass('GET /api/mobile/messages/threads');
      else fail('GET /api/mobile/messages/threads', 'status=' + threads.status);
    } catch (e) {
      fail('GET /api/mobile/messages/threads', e.message);
    }

    try {
      const latest = await mobileRequest('GET', '/api/mobile/app/latest?platform=android');
      if (latest.ok && latest.data.latest) pass('GET /api/mobile/app/latest');
      else fail('GET /api/mobile/app/latest', 'status=' + latest.status);
    } catch (e) {
      fail('GET /api/mobile/app/latest', e.message);
    }

    try {
      const devices = await mobileRequest('GET', '/api/mobile/device/list');
      if (devices.ok && Array.isArray(devices.data.devices)) pass('GET /api/mobile/device/list');
      else fail('GET /api/mobile/device/list', 'status=' + devices.status);
    } catch (e) {
      fail('GET /api/mobile/device/list', e.message);
    }

    try {
      const feed2 = await mobileRequest('GET', '/api/mobile/posts?limit=5');
      if (feed2.ok && 'has_more' in feed2.data && 'next_cursor' in feed2.data) {
        pass('GET /api/mobile/posts returns next_cursor + has_more');
      } else fail('GET /api/mobile/posts cursor fields', JSON.stringify(feed2.data));
    } catch (e) {
      fail('GET /api/mobile/posts cursor fields', e.message);
    }

    try {
      const logout = await mobileRequest('POST', '/api/mobile/auth/logout', {
        device_id: deviceId,
        refresh_token: mobileRefresh,
      });
      if (logout.ok && logout.data.ok) pass('POST /api/mobile/auth/logout');
      else fail('POST /api/mobile/auth/logout', 'status=' + logout.status);
    } catch (e) {
      fail('POST /api/mobile/auth/logout', e.message);
    }
  }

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
      env: {
        ...process.env,
        PORT: String(PORT),
        // Avoid server.js exiting when parent shell has NODE_ENV=production but no JWT_SECRET set.
        JWT_SECRET: process.env.JWT_SECRET || 'kliq365-test-backend-local-only-not-for-deploy',
      },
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
