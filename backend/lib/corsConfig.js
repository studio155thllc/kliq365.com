'use strict';

/** Headers mobile + web clients send on API requests (must be listed for browser preflight). */
const MOBILE_CORS_HEADERS = [
  'Content-Type',
  'Authorization',
  'Accept',
  'Origin',
  'X-Device-ID',
  'X-App-Version',
  'X-Platform',
];

/**
 * Build static CORS allowlist from env (FRONTEND_URL, CORS_ORIGINS, production domains).
 */
function buildStaticOrigins() {
  const frontend =
    process.env.FRONTEND_URL || process.env.VITE_APP_URL || 'http://localhost:3000';
  return [
    frontend,
    'https://kliq365.com',
    'https://www.kliq365.com',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...(String(process.env.CORS_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)),
  ].map((o) => String(o).replace(/\/$/, ''));
}

/**
 * Dynamic preview origins (Vercel, Railway, Cursor cloud) — browser-only concern;
 * native iOS/Android skip CORS entirely.
 */
const PREVIEW_ORIGIN_RES = [
  /^https:\/\/([a-z0-9-]+\.)*vercel\.app$/i,
  /^https:\/\/([a-z0-9-]+\.)*up\.railway\.app$/i,
  /^https:\/\/([a-z0-9-]+\.)*cursor\.com$/i,
  /^https:\/\/([a-z0-9-]+\.)*cursorusercontent\.com$/i,
];

function isAllowedOrigin(origin, staticOrigins) {
  if (!origin) return true;
  const o = String(origin).replace(/\/$/, '');
  if (staticOrigins.includes(o)) return true;
  if (process.env.NODE_ENV !== 'production') return true;
  if (PREVIEW_ORIGIN_RES.some((re) => re.test(o))) return true;
  const patterns = String(process.env.CORS_ORIGIN_PATTERNS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const pat of patterns) {
    try {
      if (new RegExp(pat, 'i').test(o)) return true;
    } catch {
      /* skip invalid regex in env */
    }
  }
  return false;
}

function createCorsConfig() {
  const staticOrigins = [...new Set(buildStaticOrigins())];
  const originFn = (origin, cb) => {
    if (isAllowedOrigin(origin, staticOrigins)) return cb(null, true);
    return cb(null, false);
  };
  return {
    staticOrigins,
    isAllowedOrigin: (origin) => isAllowedOrigin(origin, staticOrigins),
    express: {
      origin: originFn,
      credentials: true,
      allowedHeaders: MOBILE_CORS_HEADERS,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    },
    socketIo: {
      origin: originFn,
      credentials: true,
      allowedHeaders: MOBILE_CORS_HEADERS,
    },
  };
}

module.exports = {
  MOBILE_CORS_HEADERS,
  buildStaticOrigins,
  isAllowedOrigin,
  createCorsConfig,
};
