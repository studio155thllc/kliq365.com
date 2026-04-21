/**
 * Validates Agora token generation (Express /api/agora/token).
 * Usage: ensure backend is on PORT (default 3001) or run: npm run test:agora
 *
 * Full video/streaming AV requires a browser with camera/mic — this only checks tokens.
 */
const path = require('path');
const http = require('http');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '..', 'backend', '.env'), override: true });

const PORT = Number(process.env.PORT || process.env.TEST_BACKEND_PORT || 3001);
const BASE = `http://127.0.0.1:${PORT}`;

function get(urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get(BASE + urlPath, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, json: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('timeout'));
    });
  });
}

(async () => {
  console.log('\n--- KLIQ365 Agora token API ---\n');
  console.log('Target:', BASE + '/api/agora/token');
  console.log('AGORA_APP_ID set:', !!(process.env.AGORA_APP_ID && String(process.env.AGORA_APP_ID).trim()));
  console.log('AGORA_APP_CERTIFICATE set:', !!(process.env.AGORA_APP_CERTIFICATE && String(process.env.AGORA_APP_CERTIFICATE).trim()));
  console.log('');

  let failed = 0;

  try {
    const sub = await get(
      '/api/agora/token?channel=test-stream&uid=1001&role=subscriber'
    );
    if (sub.status === 200 && sub.json?.token && sub.json?.appId) {
      console.log('✅ GET subscriber: 200, token + appId present');
    } else if (sub.status === 503) {
      console.log('❌ Agora not configured (503). Set AGORA_APP_ID and AGORA_APP_CERTIFICATE in backend/.env');
      failed++;
    } else {
      console.log('❌ GET subscriber:', sub.status, sub.json || sub.raw);
      failed++;
    }

    const pub = await get('/api/agora/token?channel=test-call&uid=1002&role=publisher');
    if (pub.status === 200 && pub.json?.token) {
      console.log('✅ GET publisher: 200, token present');
    } else {
      console.log('❌ GET publisher:', pub.status, pub.json || pub.raw);
      failed++;
    }
  } catch (e) {
    console.error('❌ Request failed:', e.message);
    console.error('   Start the backend: npm run backend');
    failed++;
  }

  console.log('\nNote: Video calls (/call) and live (/live/room) need the SPA + camera/mic in a browser.');
  console.log('');
  process.exit(failed > 0 ? 1 : 0);
})();
