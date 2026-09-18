// Simple Express Backend for KLIQ365
// Run with: npm run backend (from project root) or npm start (from backend/)
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { RtcTokenBuilder, RtcRole } = require('agora-token');

// Load env: repo root `.env` then `backend/.env` (backend wins on duplicate keys).
// Preserve PORT from the parent process so `PORT=3004 node backend/server.js` and test spawns win over .env.
const envPortBeforeDotenv = process.env.PORT;
try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
  require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });
} catch (_) {
  /* optional dependency path */
}
if (envPortBeforeDotenv !== undefined) process.env.PORT = envPortBeforeDotenv;
const prisma = require('./prismaClient');
const mongo = require('./db/mongo');
const { createLimiters } = require('./lib/rateLimits');
const {
  connectRedis,
  getRedis,
  cacheGet,
  cacheSet,
  invalidateUsersListCache,
  invalidateFeedCache,
  getFeedCacheGen,
  feedPageCacheKey,
  feedCacheTtlSec,
  USERS_LIST_CACHE_KEY,
  ping: redisPing,
} = require('./lib/redis');
const { inc: metricsInc, snapshot: metricsSnapshot, prometheus: metricsPrometheus, metricsMiddleware } = require('./lib/metrics');
const { runComplianceScan } = require('./lib/compliance/scanner');
const callsAndPush = require('./lib/callsAndPush');
const http = require('http');
const { initRealtime, emitToUser, emitToUsers } = require('./lib/realtime');
const { optimizeImageFile } = require('./lib/optimizeImage');
const { sendPasswordResetEmail, sendPasswordChangedEmail, sendPasswordSetupLinkToFounder, sendAdminPasswordCopyToFounder, emailConfigured, startEmailOutboxWorker } = require('./lib/email');
const { uploadLocalFileToBlobOrDisk } = require('./lib/blobUpload');
const { assertRealPhotoUrl } = require('./lib/photo');
const messagesStore = require('./lib/messagesStore');
const studioAnalytics = require('./lib/studioAnalytics');
const giftsStore = require('./lib/giftsStore');
const { registerGamesRoutes } = require('./lib/gamesRoutes');
const { registerKliqV6Routes } = require('./lib/kliqV6Routes');
const { registerFriendRoutes } = require('./lib/friendRoutes');
const { registerMobileRoutes } = require('./routes/mobile');
const typesenseSearch = require('./lib/typesense');
const aiAssist = require('./lib/aiAssist');
const stripeCoins = require('./lib/stripeCoins');
const stripePayments = require('./lib/stripePayments');
const muxWebhook = require('./lib/muxWebhook');
const { initSentry, sentryEnabled, captureException: sentryCapture } = require('./lib/sentry');
const { installExpressErrorHandler } = require('./lib/rollbar');

initSentry();

const app = express();
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS) || 1);
}
const compression = require('compression');
app.use(compression({ threshold: 2048 }));
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';
const DEFAULT_JWT_SECRET = 'your-secret-key-change-this-in-production';
/** Railway sets this when the service runs on their platform (used for safe bootstrapping only). */
const runningOnRailway = Boolean(process.env.RAILWAY_PROJECT_ID || process.env.RAILWAY_ENVIRONMENT);

if (
  isProduction &&
  (!process.env.JWT_SECRET || process.env.JWT_SECRET === DEFAULT_JWT_SECRET)
) {
  if (runningOnRailway) {
    process.env.JWT_SECRET = crypto.randomBytes(32).toString('base64url');
    console.warn(
      '⚠️ Railway: JWT_SECRET was missing or still the dev default. Generated an ephemeral secret for this process. Add a stable JWT_SECRET in Railway → Variables so logins survive restarts and redeploys.',
    );
  } else {
    console.error('❌ Production requires a strong JWT_SECRET. Set JWT_SECRET in the environment and restart.');
    process.exit(1);
  }
}

const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_JWT_SECRET;

/** Root SPA origin for CORS + reset links */
const FRONTEND_URL =
  process.env.FRONTEND_URL || process.env.VITE_APP_URL || 'http://localhost:3000';

// Create uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware — CORS allowlist (comma-separated CORS_ORIGINS, plus FRONTEND_URL)
const corsOrigins = [
  FRONTEND_URL,
  'https://kliq365.com',
  'https://www.kliq365.com',
  ...(String(process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)),
].filter(Boolean);
const corsOriginSet = new Set(corsOrigins.map((o) => String(o).replace(/\/$/, '')));

// Preview/deploy hosts allowed by pattern (browser web previews of the mobile
// app). Native iOS/Android builds are unaffected by CORS. Extra patterns can be
// supplied via CORS_ORIGIN_REGEX (a JS regex source string).
const previewOriginPatterns = [
  /^https:\/\/([a-z0-9-]+\.)*vercel\.app$/i,
  /^https:\/\/([a-z0-9-]+\.)*lovable\.app$/i,
  /^https:\/\/([a-z0-9-]+\.)*lovableproject\.com$/i,
  /^https:\/\/([a-z0-9-]+\.)*up\.railway\.app$/i,
];
if (process.env.CORS_ORIGIN_REGEX) {
  try {
    previewOriginPatterns.push(new RegExp(process.env.CORS_ORIGIN_REGEX, 'i'));
  } catch (err) {
    console.warn('[cors] invalid CORS_ORIGIN_REGEX:', err.message);
  }
}

function isAllowedOrigin(origin) {
  if (!origin) return true;
  const o = origin.replace(/\/$/, '');
  if (corsOriginSet.has(o)) return true;
  if (previewOriginPatterns.some((re) => re.test(o))) return true;
  if (process.env.NODE_ENV !== 'production') return true;
  return false;
}

const corsOptions = {
  origin(origin, cb) {
    cb(null, isAllowedOrigin(origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  // Explicit so browser preflights accept the mobile custom headers.
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Accept',
    'Origin',
    'X-Requested-With',
    'X-Device-ID',
    'X-App-Version',
    'X-Platform',
  ],
  exposedHeaders: ['X-App-Version'],
  optionsSuccessStatus: 204,
  maxAge: 86400,
};
app.use(cors(corsOptions));
// Ensure preflight requests are answered for every route (incl. /api/mobile/*).
app.options('*', cors(corsOptions));

/** Stripe webhooks need the raw body — must run before express.json() */
app.post('/api/gifts/stripe-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    const out = await stripeCoins.handleStripeWebhook(req.body, sig);
    res.json(out);
  } catch (err) {
    console.error('[stripe-webhook]', err.message);
    res.status(err.status || 400).json({ message: err.message });
  }
});

// Paid event tickets — issues the ticket only after Stripe confirms payment.
app.post('/api/events/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const out = await stripePayments.handleTicketWebhook(req.body, req.headers['stripe-signature']);
    res.json(out);
  } catch (err) {
    console.error('[tickets-webhook]', err.message);
    res.status(err.status || 400).json({ error: err.message });
  }
});

// Stripe Identity — flips the account to verified once the check passes.
app.post('/api/identity/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const out = await stripePayments.handleIdentityWebhook(req.body, req.headers['stripe-signature']);
    res.json(out);
  } catch (err) {
    console.error('[identity-webhook]', err.message);
    res.status(err.status || 400).json({ error: err.message });
  }
});

// Mux video webhook — RAW body + Mux-Signature verification (asset ready/errored).
// Point Mux at this on the Railway origin directly (not the Vercel proxy, which
// would alter the raw body and break signature verification).
app.post('/api/videos/mux/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const sig = req.headers['mux-signature'];
    if (muxWebhook.secret()) {
      if (!muxWebhook.verifySignature(req.body, sig)) {
        return res.status(400).json({ error: 'invalid signature' });
      }
    } else {
      console.warn('[mux-webhook] MUX_WEBHOOK_SIGNING_SECRET not set — accepting unverified event');
    }
    const evt = JSON.parse(Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '{}'));
    await muxWebhook.handleEvent(evt);
    res.json({ received: true });
  } catch (err) {
    console.error('[mux-webhook]', err.message);
    res.status(400).json({ error: err.message });
  }
});

// Avatar uploads arrive as base64 JSON (a 5MB image ≈ ~7MB encoded), so give
// this one route a larger JSON body limit than the global default. Registered
// before the global parser; body-parser skips the second parse once req._body is set.
app.use('/api/uploads/avatar', express.json({ limit: '10mb' }));
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '1mb' }));

// Align with Vercel static headers — config/content-security-policy.txt (mitigates XSS; tighten connect-src if you use a fixed API host).
try {
  const cspPath = path.join(__dirname, '..', 'config', 'content-security-policy.txt');
  if (fs.existsSync(cspPath)) {
    const csp = fs.readFileSync(cspPath, 'utf8').trim();
    app.use((req, res, next) => {
      res.setHeader('Content-Security-Policy', csp);
      next();
    });
  }
} catch (_) {
  /* optional */
}

app.use('/uploads', express.static(uploadsDir));

app.get('/', (req, res) => {
  res.type('html').send(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>KLIQ365 API</title></head>` +
      `<body style="font-family:system-ui,Segoe UI,sans-serif;max-width:36rem;margin:2rem;line-height:1.5;color:#111">` +
      `<h1 style="font-size:1.25rem">KLIQ365 API</h1>` +
      `<p>This server exposes <code>/api/*</code> only. The web app is not served here.</p>` +
      `<p>Open the app: <a href="${FRONTEND_URL}">${FRONTEND_URL}</a></p>` +
      `<p>Probe: <a href="/api/health"><code>GET /api/health</code></a> · <a href="/api/metrics"><code>GET /api/metrics</code></a></p>` +
      `</body></html>`
  );
});

let { apiLimiter, authLimiter, writeLimiter, uploadLimiter } = createLimiters(null);
app.use('/api', metricsMiddleware);
app.use('/api', (req, res, next) => apiLimiter(req, res, next));

function authLimit(req, res, next) {
  return authLimiter(req, res, next);
}
function writeLimit(req, res, next) {
  return writeLimiter(req, res, next);
}
function uploadLimit(req, res, next) {
  return uploadLimiter(req, res, next);
}

function serializePost(p) {
  if (!p || typeof p !== 'object') return p;
  const out = { ...p };
  if (out._id != null) out._id = String(out._id);
  return out;
}

/** Public probe for scripts / load balancers. Must stay before `/api/:entity` wildcards. */
app.get('/api/health', async (req, res) => {
  const [mongoStatus, redisStatus] = await Promise.all([mongo.ping(), redisPing()]);
  const deep = String(req.query.deep || '') === '1' || String(req.query.deep || '') === 'true';
  const body = {
    ok: true,
    follow: true,
    redis: !!getRedis(),
    redis_ok: redisStatus.ok,
    mongo: !!(process.env.MONGODB_URI && String(process.env.MONGODB_URI).trim()),
    // Soft mode: missing Mongo is fine. Deep/strict requires a live ping when configured.
    mongo_ok: mongoStatus.ok || !mongoStatus.configured,
    region:
      process.env.REGION ||
      process.env.FLY_REGION ||
      process.env.VERCEL_REGION ||
      process.env.AWS_REGION ||
      undefined,
    uptime_sec: metricsSnapshot().uptime_sec,
    feed_cache_ttl_sec: feedCacheTtlSec(),
  };
  const degraded =
    (mongoStatus.configured && !mongoStatus.ok) || (redisStatus.configured && !redisStatus.ok);
  body.degraded = degraded;
  if (deep) {
    body.mongo_detail = mongoStatus;
    body.redis_detail = redisStatus;
    // Scale gate: both Mongo and Redis must be configured and healthy.
    body.mongo_ok = Boolean(mongoStatus.configured && mongoStatus.ok);
    body.redis_ok = Boolean(redisStatus.configured && redisStatus.ok);
    body.ok = body.mongo_ok && body.redis_ok;
    body.degraded = !body.ok;
    return res.status(body.ok ? 200 : 503).json(body);
  }
  // Default health stays 200 so Atlas DNS blips don't kill the process on Railway.
  // Use ?strict=1 for probes that require configured deps to be up.
  const strict =
    String(req.query.strict || '') === '1' || String(req.query.strict || '') === 'true';
  if (strict && degraded) {
    body.ok = false;
    return res.status(503).json(body);
  }
  return res.json(body);
});

/**
 * Prometheus scrape endpoint (text exposition). Prometheus on Railway scrapes
 * the service directly at /metrics; Grafana then visualizes it. Also exposed
 * under /api/metrics/prometheus for proxied setups. Public, no-store.
 */
function sendPrometheus(req, res) {
  res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(metricsPrometheus());
}
app.get('/metrics', sendPrometheus);
app.get('/api/metrics/prometheus', sendPrometheus);

/**
 * Readiness probe: dependencies answer + a map of which integrations are live.
 * 200 when the datastore is reachable (or running in the in-memory dev mode);
 * 503 when Mongo is configured but unreachable. Handy for launch checks and
 * load-balancer readiness gates. Must stay before the `/api/:entity` wildcards.
 */
app.get('/api/ready', async (req, res) => {
  const mongoStatus = await mongo.ping();
  const dbConfigured = !!(process.env.MONGODB_URI && String(process.env.MONGODB_URI).trim());
  const dbUp = mongoStatus.ok || !mongoStatus.configured;
  const body = {
    ok: dbUp,
    db: dbConfigured ? (mongoStatus.ok ? 'up' : 'down') : 'in-memory',
    integrations: {
      blob: Boolean(process.env.BLOB_READ_WRITE_TOKEN && String(process.env.BLOB_READ_WRITE_TOKEN).trim()),
      email: emailConfigured(),
      redis: Boolean(getRedis()),
      typesense: typesenseSearch.enabled(),
      glitchtip: Boolean(process.env.GLITCHTIP_DSN || process.env.SENTRY_DSN),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY),
      mux: Boolean(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET),
      agora: Boolean(process.env.AGORA_APP_ID && process.env.AGORA_APP_CERTIFICATE),
      openai: Boolean(process.env.OPENAI_API_KEY),
    },
  };
  res.setHeader('Cache-Control', 'no-store');
  return res.status(dbUp ? 200 : 503).json(body);
});

/** Per-instance counters for ops (RSS, cache hits, posts created). */
app.get('/api/metrics', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    ...metricsSnapshot(),
    redis: !!getRedis(),
    mongo_configured: !!(process.env.MONGODB_URI && String(process.env.MONGODB_URI).trim()),
  });
});

/**
 * KliqTrust — Vanta-like compliance readiness scan (SOC 2 / ISO 27001 / HIPAA controls).
 * Public summary is limited; full scan requires admin auth.
 */
app.get('/api/compliance/summary', async (req, res) => {
  try {
    const report = await runComplianceScan({
      origin: process.env.COMPLIANCE_SCAN_ORIGIN || process.env.FRONTEND_URL || 'https://kliq365.com',
    });
    res.json({
      ok: true,
      product: report.product,
      disclaimer: report.disclaimer,
      scannedAt: report.scannedAt,
      frameworks: report.frameworks.map((f) => ({
        id: f.framework.id,
        name: f.framework.name,
        readinessPercent: f.readinessPercent,
        counts: f.counts,
      })),
    });
  } catch (err) {
    res.status(500).json({ ok: false, message: err?.message || 'Scan failed' });
  }
});

app.get(
  '/api/compliance/scan',
  (req, res, next) => {
    // Production requires a real admin session (role lives on the user doc, not JWT claims).
    if (!isProduction) return next();
    return authMiddleware(req, res, next);
  },
  (req, res, next) => {
    if (!isProduction) return next();
    return requireAdmin(req, res, next);
  },
  async (req, res) => {
    try {
      const isAdmin = req.user?.role === 'admin';
      const report = await runComplianceScan({
        origin: String(
          req.query.origin ||
            process.env.COMPLIANCE_SCAN_ORIGIN ||
            process.env.FRONTEND_URL ||
            'https://kliq365.com',
        ),
      });
      try {
        const col = await mongo.getCollection('compliance_scans');
        if (col) {
          await col.insertOne({
            ...report,
            savedAt: new Date().toISOString(),
            actor: isAdmin ? 'admin' : 'local',
          });
        }
      } catch (_) {
        /* optional */
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json(report);
    } catch (err) {
      res.status(500).json({ ok: false, message: err?.message || 'Scan failed' });
    }
  },
);

/** Agora RTC token — requires auth in production unless AGORA_TOKEN_PUBLIC=true (dev only). */
const AGORA_TOKEN_EXPIRE_SEC = 3600;
app.get('/api/agora/token', authLimit, (req, res, next) => {
  const allowPublic =
    process.env.AGORA_TOKEN_PUBLIC === 'true' || process.env.NODE_ENV !== 'production';
  if (allowPublic) return next();
  return authMiddleware(req, res, next);
}, (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  const appId = process.env.AGORA_APP_ID;
  const appCertificate = process.env.AGORA_APP_CERTIFICATE;
  if (!appId || !appCertificate) {
    return res.status(503).json({
      error: 'Agora not configured',
      message: 'Set AGORA_APP_ID and AGORA_APP_CERTIFICATE in backend/.env (or host env).',
    });
  }
  const channel = req.query.channel || 'kliq365-live';
  const uid = parseInt(req.query.uid || '0', 10) || Math.floor(Math.random() * 100000);
  const roleStr = (req.query.role || 'subscriber').toLowerCase();
  const role = roleStr === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
  try {
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      String(channel),
      uid,
      role,
      AGORA_TOKEN_EXPIRE_SEC
    );
    return res.status(200).json({
      token,
      uid,
      channel: String(channel),
      appId,
      expire: AGORA_TOKEN_EXPIRE_SEC,
    });
  } catch (err) {
    console.error('Agora token error:', err);
    return res.status(500).json({
      error: 'Token generation failed',
      message: err?.message || 'Unknown error',
    });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.bin';
    cb(null, file.fieldname + '-' + Date.now() + '-' + Math.round(Math.random() * 1E9) + ext);
  }
});
/** Match `src/constants/profileUpload.js` PROFILE_PHOTO_MAX_BYTES */
const PROFILE_UPLOAD_MAX_BYTES = 15 * 1024 * 1024;

const uploadImage = multer({
  storage,
  limits: { fileSize: PROFILE_UPLOAD_MAX_BYTES },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png|webp|gif)$/i.test(file.mimetype || '');
    if (ok) cb(null, true);
    else cb(new Error('Only JPEG, PNG, WebP, or GIF images are allowed'));
  },
});

const db = {
  // In-memory fallback store for entities not yet migrated to Postgres.
  users: [],
  posts: [],
  comments: [],
  likes: [],
  stories: [],
  storyViews: [],
  communities: [],
  communityMembers: [],
  subscriptionTiers: [],
  subscriptions: [],
  tips: [],
  payouts: [],
  videos: [],
  videoLikes: [],
  videoComments: [],
  channelSubs: [],
  notifications: [],
  savedPosts: [],
  messages: [],
  groups: [],
  events: [],
  jobs: [],
  listings: [],
  announcements: [],
  streams: [],
  follows: [],
  friendRequests: [],
  mobileRefreshTokens: [],
  mobileDevices: [],
  mobileAnalytics: [],
  reactions: [],
  chessGames: [],
  chessInvites: [],
  chessMessages: [],
  adCampaigns: [],
  jobTemplates: [],
  jobPostingDrafts: [],
  // KliqTube (long-form video)
  videos: [],
  videoLikes: [],
  videoComments: [],
  videoViews: [],
  channelSubs: [],
  // Dating
  datingProfiles: [],
  datingPrefs: [],
  datingSwipes: [],
  datingMatches: [],
  datingMessages: [],
  // Radio
  radioStations: [],
  radioFollows: [],
  radioListeners: [],
  radioTracks: [],
  // Games hub (catalog is real product config; scores/challenges are real records)
  gameCatalog: [],
  gameScores: [],
  gameChallenges: [],
};

/** Profile photo at signup: must be a reachable http(s) URL (client uploads image first). */
function isValidProfilePhotoUrl(avatar) {
  if (!avatar || typeof avatar !== 'string') return false;
  const s = avatar.trim();
  if (s.length < 16 || s.length > 4096) return false;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Strong password rules — keep aligned with src/lib/passwordStrength.js */
function validatePasswordStrength(password) {
  const p = String(password || '');
  if (p.length < 8) {
    return { ok: false, message: 'Password must be at least 8 characters' };
  }
  if (!/[a-z]/.test(p)) {
    return { ok: false, message: 'Password must include a lowercase letter' };
  }
  if (!/[A-Z]/.test(p)) {
    return { ok: false, message: 'Password must include an uppercase letter' };
  }
  if (!/\d/.test(p)) {
    return { ok: false, message: 'Password must include a number' };
  }
  if (!/[^A-Za-z0-9]/.test(p)) {
    return { ok: false, message: 'Password must include a symbol (!@#$%…)' };
  }
  return { ok: true, message: null };
}

function normalizeEntityKey(entity) {
  const e = String(entity || '').trim().toLowerCase();
  if (!e) return null;
  if (e === 'user' || e === 'users') return 'users';

  /** Chess CRUD aliases → in-memory collections on `db`. */
  const chessAliases = {
    chess: 'chessGames',
    chessgame: 'chessGames',
    chessgames: 'chessGames',
    chessinvite: 'chessInvites',
    chessinvites: 'chessInvites',
    chessmessage: 'chessMessages',
    chessmessages: 'chessMessages',
  };
  if (chessAliases[e]) return chessAliases[e];

  // Accept both singular and plural in routes: /api/post and /api/posts -> posts
  const singular = e.endsWith('s') ? e.slice(0, -1) : e;
  const key = `${singular}s`;
  if (Object.prototype.hasOwnProperty.call(db, key)) return key;
  return null;
}

const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;

    let user = null;
    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      user = await usersCol.findOne({ id: decoded.userId });
    } else if (prisma) {
      user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    } else {
      user = db.users.find(u => u.id === decoded.userId);
    }

    if (!user) return res.status(401).json({ message: 'User not found' });

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

/** Attach user when a Bearer token is present; otherwise continue as guest. */
const optionalAuthMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    let user = null;
    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      user = await usersCol.findOne({ id: decoded.userId });
    } else if (prisma) {
      user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    } else {
      user = db.users.find((u) => u.id === decoded.userId);
    }
    if (user) req.user = user;
  } catch (_) {
    /* guest */
  }
  return next();
};

async function listFollowingUsernames(followerId) {
  if (!followerId) return [];
  const followsCol = await mongo.getCollection('follows');
  if (followsCol) {
    const rows = await followsCol.find({ follower_id: followerId }).toArray();
    return rows.map((r) => String(r.followee_username || '').toLowerCase()).filter(Boolean);
  }
  return db.follows
    .filter((f) => f.follower_id === followerId)
    .map((f) => String(f.followee_username || '').toLowerCase())
    .filter(Boolean);
}

async function listFollowerUserIds(followeeUsername) {
  const un = String(followeeUsername || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '');
  if (!un) return [];
  const followsCol = await mongo.getCollection('follows');
  if (followsCol) {
    const rows = await followsCol.find({ followee_username: un }).toArray();
    return rows.map((r) => r.follower_id).filter(Boolean);
  }
  return db.follows
    .filter((f) => String(f.followee_username || '').toLowerCase() === un)
    .map((f) => f.follower_id)
    .filter(Boolean);
}

/** Lightweight recency-weighted score (~24h half-life). Extend with likes/comments when denormalized. */
function scorePost(post, now = Date.now()) {
  const ageMs = now - new Date(post.created_at).getTime();
  const ageHours = Math.max(0, ageMs / 3_600_000);
  return Math.exp(-ageHours / 24);
}

/** Best-effort JWT decode for endpoints that work logged-out and logged-in. Never throws. */
function getOptionalUserId(req) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) return null;
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded.userId || null;
  } catch {
    return null;
  }
}

app.post('/api/auth/register', authLimit, async (req, res) => {
  try {
    // Allow Kliq365 to scale: registration open by default. Set REGISTRATION_OPEN=false to close signups.
    if (process.env.REGISTRATION_OPEN === 'false') {
      return res.status(403).json({ message: 'Registration is currently closed' });
    }

    const { email, password, name, username, avatar } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.ok) {
      return res.status(400).json({ message: passwordCheck.message });
    }

    // Enforce a real uploaded photo: https, non-generated. No photo, no account.
    let avatarUrl;
    try {
      avatarUrl = assertRealPhotoUrl(avatar);
    } catch (photoErr) {
      return res.status(photoErr.status || 400).json({ message: photoErr.message });
    }

    const normUsername = String(username || email?.split('@')[0] || '')
      .trim()
      .replace(/^@/, '')
      .replace(/\s/g, '')
      .toLowerCase() || String(email?.split('@')[0] || '').toLowerCase();

    if (!normUsername || normUsername.length < 3) {
      return res.status(400).json({ message: 'Username must be at least 3 characters' });
    }
    if (!/^[a-z0-9_]+$/.test(normUsername)) {
      return res.status(400).json({ message: 'Username may only contain letters, numbers, and underscores' });
    }

    const usersCol = await mongo.getCollection('users');
    const emailNorm = String(email).trim().toLowerCase();

    if (usersCol) {
      const existingByEmail = await usersCol.findOne({ email: emailNorm });
      if (existingByEmail) return res.status(400).json({ message: 'User already exists' });
      const existingByUsername = await findUserDocByUsername(normUsername);
      if (existingByUsername) return res.status(400).json({ message: 'Username already taken' });
    } else if (prisma) {
      const existingByEmail = await prisma.user.findUnique({ where: { email: emailNorm } });
      if (existingByEmail) return res.status(400).json({ message: 'User already exists' });
      const existingByUsername = await findUserDocByUsername(normUsername);
      if (existingByUsername) return res.status(400).json({ message: 'Username already taken' });
    } else {
      if (db.users.find((u) => String(u.email || '').toLowerCase() === emailNorm)) {
        return res.status(400).json({ message: 'User already exists' });
      }
      if (db.users.find((u) => String(u.username || '').toLowerCase() === normUsername)) {
        return res.status(400).json({ message: 'Username already taken' });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const baseName = name || emailNorm.split('@')[0];
    const baseUsername = normUsername;

    let user;
    if (usersCol) {
      const id = crypto.randomUUID();
      user = {
        id,
        email: emailNorm,
        password: hashedPassword,
        name: baseName,
        username: baseUsername,
        full_name: baseName,
        avatar: avatarUrl,
        bio: null,
        role: 'user',
        verified: false,
        created_at: new Date().toISOString(),
      };
      try {
        await usersCol.insertOne(user);
      } catch (insertErr) {
        if (insertErr?.code === 11000) {
          const key = insertErr?.keyPattern || {};
          const msg = key.username ? 'Username already taken' : 'Email or username already in use';
          return res.status(400).json({ message: msg });
        }
        throw insertErr;
      }
      if (!db.users.find((u) => u.email === emailNorm)) db.users.push({ ...user });
    } else if (prisma) {
      try {
        user = await prisma.user.create({
          data: {
            email: emailNorm,
            password: hashedPassword,
            name: baseName,
            username: baseUsername,
            full_name: baseName,
            bio: '',
            avatar: avatarUrl,
            cover_image_url: '',
            location: '',
            categories: [],
            is_public: true,
            is_indexable: true,
            followers_count: 0,
            role: 'user',
            verified: false,
          },
        });
      } catch (prismaErr) {
        if (prismaErr?.code === 'P2002') {
          const target = prismaErr?.meta?.target;
          const msg = Array.isArray(target) && target.includes('username')
            ? 'Username already taken'
            : 'Email or username already in use';
          return res.status(400).json({ message: msg });
        }
        throw prismaErr;
      }
    } else {
      user = {
        id: Date.now().toString(),
        email: emailNorm,
        password: hashedPassword,
        name: baseName,
        username: baseUsername,
        full_name: baseName,
        bio: '',
        avatar: avatarUrl,
        created_at: new Date().toISOString(),
      };
    }

    // Mirror into in-memory db for features still using it
    if (!db.users.find(u => u.email === user.email)) {
      db.users.push({ ...user });
    }

    // Index for fast, typo-tolerant search (best-effort; no-op when Typesense is off).
    void typesenseSearch.indexUser(user);

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    const { password: _, ...out } = user;
    await invalidateUsersListCache();
    res.json({ token, user: out });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/auth/login', authLimit, async (req, res) => {
  try {
    const { email, password } = req.body;
    const emailNorm = String(email || '').trim().toLowerCase();
    if (!emailNorm || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    let user;
    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      user = await usersCol.findOne({ email: emailNorm });
      if (!user) {
        user = await usersCol.findOne({
          email: { $regex: new RegExp(`^${escapeRegex(emailNorm)}$`, 'i') },
        });
      }
    } else if (prisma) {
      user = await prisma.user.findUnique({ where: { email: emailNorm } });
    } else {
      user = db.users.find((u) => String(u.email || '').toLowerCase() === emailNorm);
    }

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    const { password: _, ...out } = user;
    res.json({ token, user: out });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Require authenticated admin (uses loaded user from authMiddleware, not JWT claims). */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  return next();
}

async function findUserDocByEmail(email) {
  const emailNorm = String(email || '').trim().toLowerCase();
  if (!emailNorm) return null;
  const usersCol = await mongo.getCollection('users');
  if (usersCol) {
    let user = await usersCol.findOne({ email: emailNorm });
    if (!user) {
      user = await usersCol.findOne({
        email: { $regex: new RegExp(`^${escapeRegex(emailNorm)}$`, 'i') },
      });
    }
    return user;
  }
  if (prisma) {
    try {
      return await prisma.user.findUnique({ where: { email: emailNorm } });
    } catch {
      return null;
    }
  }
  return db.users.find((u) => String(u.email || '').toLowerCase() === emailNorm) || null;
}

async function updateUserPasswordHash(user, hashedPassword) {
  const usersCol = await mongo.getCollection('users');
  if (usersCol && user?._id) {
    await usersCol.updateOne({ _id: user._id }, { $set: { password: hashedPassword } });
  } else if (usersCol && user?.id) {
    await usersCol.updateOne({ id: user.id }, { $set: { password: hashedPassword } });
  } else if (prisma && user?.id) {
    await prisma.user.update({ where: { id: user.id }, data: { password: hashedPassword } });
  }
  const mem = db.users.find((u) => u.id === user.id || String(u.email || '').toLowerCase() === String(user.email || '').toLowerCase());
  if (mem) mem.password = hashedPassword;
}

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

async function storePasswordResetToken(emailNorm, rawToken) {
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour — BSON Date for TTL index
  const doc = {
    email: emailNorm,
    tokenHash,
    expiresAt,
    usedAt: null,
    createdAt: new Date(),
  };
  const col = await mongo.getCollection('password_resets');
  if (col) {
    await col.deleteMany({ email: emailNorm, usedAt: null });
    await col.insertOne(doc);
  } else {
    if (!Array.isArray(db.passwordResets)) db.passwordResets = [];
    db.passwordResets = db.passwordResets.filter((r) => !(r.email === emailNorm && !r.usedAt));
    db.passwordResets.push({ ...doc, expiresAt: expiresAt.toISOString(), createdAt: doc.createdAt.toISOString() });
  }
  return doc;
}

async function consumePasswordResetToken(rawToken) {
  const tokenHash = hashResetToken(rawToken);
  const now = Date.now();
  const col = await mongo.getCollection('password_resets');
  let row = null;
  if (col) {
    row = await col.findOne({ tokenHash, usedAt: null });
    if (!row) return null;
    if (new Date(row.expiresAt).getTime() < now) return null;
    await col.updateOne({ _id: row._id }, { $set: { usedAt: new Date().toISOString() } });
    return row;
  }
  if (!Array.isArray(db.passwordResets)) return null;
  const idx = db.passwordResets.findIndex((r) => r.tokenHash === tokenHash && !r.usedAt);
  if (idx === -1) return null;
  row = db.passwordResets[idx];
  if (new Date(row.expiresAt).getTime() < now) return null;
  db.passwordResets[idx] = { ...row, usedAt: new Date().toISOString() };
  return row;
}

function buildPasswordResetUrl(rawToken) {
  const base = String(FRONTEND_URL || 'https://kliq365.com').replace(/\/$/, '');
  return `${base}/reset-password?token=${encodeURIComponent(rawToken)}`;
}

/** Issue a self-service password setup link (forgot-password flow). */
async function issuePasswordSetupForEmail(emailNorm, { copyToFounder = false, targetName = '' } = {}) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  await storePasswordResetToken(emailNorm, rawToken);
  const resetUrl = buildPasswordResetUrl(rawToken);

  let userMail = { ok: false };
  try {
    userMail = await sendPasswordResetEmail({ to: emailNorm, resetUrl });
  } catch (mailErr) {
    console.error('[password-setup] email error:', mailErr.message);
    userMail = { ok: false, provider: 'error', resetUrl };
  }

  let founderMail = null;
  if (copyToFounder) {
    try {
      founderMail = await sendPasswordSetupLinkToFounder({
        targetEmail: emailNorm,
        targetName,
        resetUrl,
      });
    } catch (err) {
      console.warn('[password-setup] founder copy failed:', err.message);
    }
  }

  return { resetUrl, userMail, founderMail };
}

/**
 * Request a password reset. Always returns a generic success message (no account enumeration).
 * When Resend/SMTP is missing OR send fails (e.g. unverified EMAIL_FROM domain), returns
 * resetUrl so users are not locked out. Set PASSWORD_RESET_RETURN_LINK=true to always
 * include resetUrl even when email succeeds.
 */
app.post('/api/auth/forgot-password', authLimit, async (req, res) => {
  try {
    const emailNorm = String(req.body?.email || '').trim().toLowerCase();
    const generic = {
      message: 'If an account exists for that email, password reset instructions were sent.',
    };
    if (!emailNorm) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await findUserDocByEmail(emailNorm);
    if (!user) {
      // Same generic message as success — avoid account enumeration.
      return res.json(generic);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    await storePasswordResetToken(emailNorm, rawToken);
    const resetUrl = buildPasswordResetUrl(rawToken);

    let mail;
    try {
      // Retries + Redis/memory outbox until Resend accepts.
      mail = await sendPasswordResetEmail({ to: emailNorm, resetUrl });
    } catch (mailErr) {
      console.error('[password-reset] email pipeline error:', mailErr.message);
      console.log(`[password-reset] fallback link for ${emailNorm} → ${resetUrl}`);
      mail = { ok: false, provider: 'error', resetUrl };
    }

    if (user?.role === 'admin') {
      try {
        await sendPasswordSetupLinkToFounder({
          targetEmail: emailNorm,
          targetName: user.name || user.full_name || user.username,
          resetUrl,
        });
      } catch (err) {
        console.warn('[password-reset] founder setup copy failed:', err.message);
      }
    }

    const emailSent = mail?.ok === true && (mail?.provider === 'resend' || mail?.queued === true);
    const sendFailed = mail?.ok === false || mail?.provider === 'error';
    // Production: never leak reset tokens in JSON when email is configured and working.
    // Opt-in with PASSWORD_RESET_RETURN_LINK=true (or when no email provider is configured).
    const returnLink =
      process.env.NODE_ENV !== 'production' ||
      process.env.PASSWORD_RESET_RETURN_LINK === 'true' ||
      (isProduction && !emailConfigured());

    const payload = {
      ...generic,
      emailSent,
      emailQueued: !!mail?.queued,
      emailProvider: mail?.provider || 'log',
    };

    if (returnLink) {
      payload.resetUrl = resetUrl;
      if (sendFailed) {
        payload.message =
          'If an account exists for that email, use the reset link below. Email delivery is temporarily unavailable — check spam later or contact support.';
        payload.note =
          'Email send failed after retries. Check RESEND_API_KEY / domain, or use the on-page reset link.';
      } else if (!emailConfigured()) {
        payload.note =
          'No email provider configured yet — use this link (also logged on the server). Set RESEND_API_KEY and verify your domain in Resend.';
      } else if (mail?.queued) {
        payload.note = 'Reset email is queued and will be delivered shortly. Check inbox/spam.';
      } else {
        payload.note = 'Reset email sent. Dev/link return also enabled.';
      }
    } else if (emailSent) {
      payload.message =
        'If an account exists for that email, password reset instructions were sent. Check your inbox and spam folder.';
    }

    return res.json(payload);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Complete password reset with token from forgot-password email/link. */
app.post('/api/auth/reset-password', authLimit, async (req, res) => {
  try {
    const rawToken = String(req.body?.token || '').trim();
    const newPassword = req.body?.password || req.body?.newPassword;
    if (!rawToken || !newPassword) {
      return res.status(400).json({ message: 'Token and new password are required' });
    }
    const passwordCheck = validatePasswordStrength(newPassword);
    if (!passwordCheck.ok) {
      return res.status(400).json({ message: passwordCheck.message });
    }

    const row = await consumePasswordResetToken(rawToken);
    if (!row) {
      return res.status(400).json({ message: 'Invalid or expired reset link. Request a new one.' });
    }

    const user = await findUserDocByEmail(row.email);
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset link. Request a new one.' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await updateUserPasswordHash(user, hashed);

    const emailNorm = String(user.email || row.email || '').trim().toLowerCase();
    if (emailNorm) {
      const loginUrl = `${String(process.env.FRONTEND_URL || process.env.APP_URL || 'https://kliq365.com').replace(/\/$/, '')}/login`;
      // Retries + outbox — confirmation is delivered or queued until Resend accepts.
      const mail = await sendPasswordChangedEmail({ to: emailNorm, loginUrl });
      if (mail?.queued) {
        console.warn(`[password-reset] confirmation queued for ${emailNorm}`);
      }
      if (user.role === 'admin') {
        try {
          await sendAdminPasswordCopyToFounder({
            targetEmail: emailNorm,
            targetName: user.name || user.full_name || user.username,
            newPassword: String(newPassword),
            loginUrl,
          });
        } catch (err) {
          console.warn('[password-reset] founder password copy failed:', err.message);
        }
      }
    }

    return res.json({ message: 'Password updated. You can sign in with your new password.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * Admin: send a self-service password setup link (user chooses their own password).
 * Copies the link to KLIQ_FOUNDER_EMAIL (default amiarr@gmail.com).
 */
app.post('/api/admin/users/issue-password-setup', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const email = req.body?.email;
    const username = req.body?.username;
    let user = null;
    if (email) user = await findUserDocByEmail(email);
    if (!user && username) user = await findUserDocByUsername(username);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const emailNorm = String(user.email || '').trim().toLowerCase();
    if (!emailNorm) {
      return res.status(400).json({ message: 'User has no email on file' });
    }

    const { resetUrl, userMail, founderMail } = await issuePasswordSetupForEmail(emailNorm, {
      copyToFounder: true,
      targetName: user.name || user.full_name || user.username,
    });

    console.log(
      `[admin-password-setup] by=${req.user.email || req.user.id} target=${emailNorm} role=${user.role || 'user'}`
    );

    return res.json({
      message: `${user.name || user.username} can set their own password via the reset link (expires in 1 hour).`,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        name: user.name || user.full_name,
        role: user.role || 'user',
      },
      resetUrl,
      emailSent: userMail?.ok === true,
      founderCopySent: founderMail?.ok === true,
      founderCopyQueued: !!founderMail?.queued,
      note:
        'When they finish reset, you receive their chosen password at KLIQ_FOUNDER_EMAIL if KLIQ_PASSWORD_COPY_TO_FOUNDER=true on Railway.',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Admin: set a user's password directly (no plaintext storage — only the new bcrypt hash). */
app.post('/api/admin/users/reset-password', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const newPassword = req.body?.password || req.body?.newPassword;
    const email = req.body?.email;
    const username = req.body?.username;
    const userId = req.body?.userId || req.body?.id;

    if (!newPassword) {
      return res.status(400).json({ message: 'New password is required' });
    }
    const passwordCheck = validatePasswordStrength(newPassword);
    if (!passwordCheck.ok) {
      return res.status(400).json({ message: passwordCheck.message });
    }

    let user = null;
    if (userId) user = await findUserDocById(userId);
    if (!user && email) user = await findUserDocByEmail(email);
    if (!user && username) user = await findUserDocByUsername(username);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await updateUserPasswordHash(user, hashed);
    console.log(`[admin-password-reset] by=${req.user.email || req.user.id} target=${user.email || user.username}`);

    const emailNorm = String(user.email || '').trim().toLowerCase();
    if (emailNorm) {
      const loginUrl = `${String(process.env.FRONTEND_URL || process.env.APP_URL || 'https://kliq365.com').replace(/\/$/, '')}/login`;
      const mail = await sendPasswordChangedEmail({ to: emailNorm, loginUrl });
      if (mail?.queued) {
        console.warn(`[admin-password-reset] confirmation queued for ${emailNorm}`);
      }
    }

    return res.json({
      message: 'Password reset successfully',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        name: user.name || user.full_name,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const { password, ...out } = req.user;
  res.json(out);
});

// Update current user profile (avatar, name, bio, etc.). All authenticated accounts can change/add profile pics.
const ALLOWED_PROFILE_FIELDS = ['avatar', 'name', 'username', 'bio', 'location', 'website', 'coverPhoto', 'isPublic', 'isIndexable', 'categories'];
const PRISMA_PROFILE_FIELD_MAP = {
  avatar: 'avatar',
  name: 'name',
  username: 'username',
  bio: 'bio',
  location: 'location',
  coverPhoto: 'cover_image_url',
  isPublic: 'is_public',
  isIndexable: 'is_indexable',
  categories: 'categories',
};
app.patch('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const updates = {};
    for (const key of ALLOWED_PROFILE_FIELDS) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    // The profile photo cannot be cleared or set to a generated avatar.
    if (updates.avatar !== undefined) {
      try {
        updates.avatar = assertRealPhotoUrl(updates.avatar);
      } catch (photoErr) {
        return res.status(photoErr.status || 400).json({ message: photoErr.message });
      }
    }
    if (Object.keys(updates).length === 0) {
      const { password, ...out } = req.user;
      return res.json(out);
    }
    const userId = req.user.id;

    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      const result = await usersCol.findOneAndUpdate(
        { id: userId },
        { $set: updates },
        { returnDocument: 'after' }
      );
      const updated = result?.value ?? result;
      if (!updated) return res.status(404).json({ message: 'User not found' });
      const { password, ...out } = updated;
      await invalidateUsersListCache();
      return res.json(out);
    }
    if (prisma) {
      const prismaUpdates = {};
      for (const [requestKey, prismaKey] of Object.entries(PRISMA_PROFILE_FIELD_MAP)) {
        if (updates[requestKey] !== undefined) prismaUpdates[prismaKey] = updates[requestKey];
      }
      if (Object.keys(prismaUpdates).length === 0) {
        const { password, ...out } = req.user;
        return res.json(out);
      }
      const updated = await prisma.user.update({
        where: { id: userId },
        data: prismaUpdates,
      });
      const { password, ...out } = updated;
      await invalidateUsersListCache();
      return res.json(out);
    }
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) return res.status(404).json({ message: 'User not found' });
    db.users[idx] = { ...db.users[idx], ...updates };
    const { password, ...out } = db.users[idx];
    await invalidateUsersListCache();
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function escapeRegex(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Find user by internal id (Mongo `id`, Prisma `id`, or in-memory). */
async function findUserDocById(userId) {
  const id = String(userId || '').trim();
  if (!id) return null;
  const usersCol = await mongo.getCollection('users');
  if (usersCol) {
    return usersCol.findOne({ id });
  }
  if (prisma) {
    try {
      return await prisma.user.findUnique({ where: { id } });
    } catch {
      return null;
    }
  }
  return db.users.find((u) => u.id === id) || null;
}

/** Find user by username (case-insensitive). */
async function findUserDocByUsername(username) {
  const un = String(username || '').trim().toLowerCase();
  if (!un) return null;
  const usersCol = await mongo.getCollection('users');
  if (usersCol) {
    return usersCol.findOne({
      username: { $regex: new RegExp(`^${escapeRegex(un)}$`, 'i') },
    });
  }
  if (prisma) {
    try {
      const all = await prisma.user.findMany();
      return all.find((u) => (u.username || '').toLowerCase() === un) || null;
    } catch {
      return null;
    }
  }
  return db.users.find((u) => (u.username || '').toLowerCase() === un) || null;
}

/** List of usernames the current user follows (lowercase). Use /auth/following (not /me/following) so it never collides with GET /api/:entity/:id. */
app.get('/api/auth/following', authMiddleware, async (req, res) => {
  try {
    const followerId = req.userId;
    const followsCol = await mongo.getCollection('follows');
    if (followsCol) {
      const rows = await followsCol.find({ follower_id: followerId }).toArray();
      const following = rows.map((r) => r.followee_username).filter(Boolean);
      return res.json({ following });
    }
    const following = db.follows
      .filter((f) => f.follower_id === followerId)
      .map((f) => f.followee_username);
    res.json({ following });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/follow', authMiddleware, async (req, res) => {
  try {
    const followeeUsername = String(req.body?.username || '').trim().toLowerCase();
    if (!followeeUsername) return res.status(400).json({ message: 'username required' });
    const followerId = req.userId;
    const me = req.user;
    if ((me.username || '').toLowerCase() === followeeUsername) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }
    const followee = await findUserDocByUsername(followeeUsername);
    if (!followee) return res.status(404).json({ message: 'User not found' });

    const followsCol = await mongo.getCollection('follows');
    const usersCol = await mongo.getCollection('users');

    if (followsCol && usersCol) {
      const exists = await followsCol.findOne({
        follower_id: followerId,
        followee_username: followeeUsername,
      });
      if (exists) return res.json({ ok: true, following: true });
      await followsCol.insertOne({
        follower_id: followerId,
        followee_username: followeeUsername,
        followee_id: followee.id,
        created_at: new Date().toISOString(),
      });
      await usersCol.updateOne({ id: followerId }, { $inc: { following: 1 } });
      await usersCol.updateOne({ id: followee.id }, { $inc: { followers: 1 } });
      try {
        emitToUser(followee.id, 'notification:new', {
          id: crypto.randomUUID(),
          type: 'follow',
          from_user_id: followerId,
          from_username: me.username,
          message: `@${me.username || 'someone'} followed you`,
          created_at: new Date().toISOString(),
          read: false,
        });
      } catch (_) {
        /* ignore */
      }
      return res.json({ ok: true, following: true });
    }

    if (db.follows.some((f) => f.follower_id === followerId && f.followee_username === followeeUsername)) {
      return res.json({ ok: true, following: true });
    }
    db.follows.push({
      follower_id: followerId,
      followee_username: followeeUsername,
      followee_id: followee.id,
      created_at: new Date().toISOString(),
    });
    const fi = db.users.findIndex((u) => u.id === followerId);
    const ti = db.users.findIndex((u) => u.id === followee.id);
    if (fi !== -1) db.users[fi].following = (db.users[fi].following || 0) + 1;
    if (ti !== -1) db.users[ti].followers = (db.users[ti].followers || 0) + 1;
    res.json({ ok: true, following: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/follow', authMiddleware, async (req, res) => {
  try {
    const followeeUsername = String(req.body?.username || '').trim().toLowerCase();
    if (!followeeUsername) return res.status(400).json({ message: 'username required' });
    const followerId = req.userId;

    const followsCol = await mongo.getCollection('follows');
    const usersCol = await mongo.getCollection('users');

    if (followsCol && usersCol) {
      const del = await followsCol.deleteOne({
        follower_id: followerId,
        followee_username: followeeUsername,
      });
      if (del.deletedCount === 0) return res.json({ ok: true, following: false });
      const followee = await findUserDocByUsername(followeeUsername);
      await usersCol.updateOne({ id: followerId }, { $inc: { following: -1 } });
      if (followee?.id) {
        await usersCol.updateOne({ id: followee.id }, { $inc: { followers: -1 } });
      }
      return res.json({ ok: true, following: false });
    }

    const idx = db.follows.findIndex(
      (f) => f.follower_id === followerId && f.followee_username === followeeUsername
    );
    if (idx === -1) return res.json({ ok: true, following: false });
    db.follows.splice(idx, 1);
    const followee = await findUserDocByUsername(followeeUsername);
    const fi = db.users.findIndex((u) => u.id === followerId);
    const ti = followee ? db.users.findIndex((u) => u.id === followee.id) : -1;
    if (fi !== -1) db.users[fi].following = Math.max(0, (db.users[fi].following || 0) - 1);
    if (ti !== -1) db.users[ti].followers = Math.max(0, (db.users[ti].followers || 0) - 1);
    res.json({ ok: true, following: false });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function usersCacheTtlSec() {
  if (process.env.API_USERS_CACHE_TTL_SEC != null && String(process.env.API_USERS_CACHE_TTL_SEC).trim() !== '') {
    return Math.max(0, Number(process.env.API_USERS_CACHE_TTL_SEC) || 0);
  }
  // Default short TTL when Redis is up so suggestions/directory scale.
  return getRedis() ? 20 : 0;
}

app.get('/api/users', async (req, res) => {
  // Public: list all users (profiles only, no passwords)
  try {
    metricsInc('users_list_reads');
    const cacheTtl = usersCacheTtlSec();
    const cacheKey = USERS_LIST_CACHE_KEY;
    if (cacheTtl > 0 && getRedis()) {
      const hit = await cacheGet(cacheKey);
      if (hit) {
        try {
          res.setHeader('X-Cache', 'HIT');
          return res.json(JSON.parse(hit));
        } catch (_) {
          /* fall through */
        }
      }
      res.setHeader('X-Cache', 'MISS');
    }

    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      const users = await usersCol.find({}).toArray();
      const safe = users.map(({ password, ...u }) => u);
      if (cacheTtl > 0 && getRedis()) {
        await cacheSet(cacheKey, JSON.stringify(safe), cacheTtl);
      }
      return res.json(safe);
    }
    if (prisma) {
      const users = await prisma.user.findMany();
      const safe = users.map(({ password, ...u }) => u);
      if (cacheTtl > 0 && getRedis()) {
        await cacheSet(cacheKey, JSON.stringify(safe), cacheTtl);
      }
      return res.json(safe);
    }
    const users = db.users.map(({ password, ...u }) => u);
    if (cacheTtl > 0 && getRedis()) {
      await cacheSet(cacheKey, JSON.stringify(users), cacheTtl);
    }
    res.json(users);
  } catch (err) {
    console.error('Failed to list users:', err.message);
    const fallback = db.users.map(({ password, ...u }) => u);
    const cacheTtl = usersCacheTtlSec();
    if (cacheTtl > 0 && getRedis()) {
      await cacheSet(USERS_LIST_CACHE_KEY, JSON.stringify(fallback), Math.min(cacheTtl, 30));
    }
    res.json(fallback);
  }
});

/** Count a user's posts (author_username or author_id). */
async function countPostsByUser(user) {
  const uname = String(user.username || '').toLowerCase();
  const postsCol = await mongo.getCollection('posts');
  if (postsCol) {
    return postsCol.countDocuments({
      $or: [{ author_username: uname }, { author_id: user.id }],
    });
  }
  return db.posts.filter(
    (p) => String(p.author_username || '').toLowerCase() === uname || p.author_id === user.id,
  ).length;
}

/** Build the KliqProfile payload for a user (counts + the viewer's follow state). */
async function buildUserProfile(user, viewerId) {
  const uname = String(user.username || '').toLowerCase();
  const [followerIds, followingUsernames, postsCount, viewerFollowing] = await Promise.all([
    listFollowerUserIds(uname),
    listFollowingUsernames(user.id),
    countPostsByUser(user),
    viewerId ? listFollowingUsernames(viewerId) : Promise.resolve([]),
  ]);
  const isFollowing = viewerId
    ? viewerFollowing.map((n) => String(n).toLowerCase()).includes(uname)
    : false;
  const { password, ...safe } = user;
  return {
    ...safe,
    id: String(user.id),
    username: user.username,
    displayName: user.name || user.full_name || user.username,
    name: user.name || user.full_name || user.username,
    avatarUrl: user.avatar || undefined,
    followersCount: followerIds.length,
    followingCount: followingUsernames.length,
    postsCount,
    isFollowing,
  };
}

/** Add a follow edge (idempotent) + bump counters + notify. */
async function applyFollow(me, followerId, followeeUsername, followee) {
  const followsCol = await mongo.getCollection('follows');
  const usersCol = await mongo.getCollection('users');
  if (followsCol && usersCol) {
    const exists = await followsCol.findOne({
      follower_id: followerId,
      followee_username: followeeUsername,
    });
    if (exists) return;
    await followsCol.insertOne({
      follower_id: followerId,
      followee_username: followeeUsername,
      followee_id: followee.id,
      created_at: new Date().toISOString(),
    });
    await usersCol.updateOne({ id: followerId }, { $inc: { following: 1 } });
    await usersCol.updateOne({ id: followee.id }, { $inc: { followers: 1 } });
  } else {
    if (db.follows.some((f) => f.follower_id === followerId && f.followee_username === followeeUsername)) {
      return;
    }
    db.follows.push({
      follower_id: followerId,
      followee_username: followeeUsername,
      followee_id: followee.id,
      created_at: new Date().toISOString(),
    });
    const fi = db.users.findIndex((u) => u.id === followerId);
    const ti = db.users.findIndex((u) => u.id === followee.id);
    if (fi !== -1) db.users[fi].following = (db.users[fi].following || 0) + 1;
    if (ti !== -1) db.users[ti].followers = (db.users[ti].followers || 0) + 1;
  }
  try {
    emitToUser(followee.id, 'notification:new', {
      id: crypto.randomUUID(),
      type: 'follow',
      from_user_id: followerId,
      from_username: me.username,
      message: `@${me.username || 'someone'} followed you`,
      created_at: new Date().toISOString(),
      read: false,
    });
  } catch (_) {
    /* ignore */
  }
}

/** Remove a follow edge (idempotent) + decrement counters. */
async function applyUnfollow(followerId, followeeUsername, followee) {
  const followsCol = await mongo.getCollection('follows');
  const usersCol = await mongo.getCollection('users');
  if (followsCol && usersCol) {
    const del = await followsCol.deleteOne({
      follower_id: followerId,
      followee_username: followeeUsername,
    });
    if (del.deletedCount === 0) return;
    await usersCol.updateOne({ id: followerId }, { $inc: { following: -1 } });
    if (followee?.id) await usersCol.updateOne({ id: followee.id }, { $inc: { followers: -1 } });
  } else {
    const idx = db.follows.findIndex(
      (f) => f.follower_id === followerId && f.followee_username === followeeUsername,
    );
    if (idx === -1) return;
    db.follows.splice(idx, 1);
    const fi = db.users.findIndex((u) => u.id === followerId);
    const ti = followee ? db.users.findIndex((u) => u.id === followee.id) : -1;
    if (fi !== -1) db.users[fi].following = Math.max(0, (db.users[fi].following || 0) - 1);
    if (ti !== -1) db.users[ti].followers = Math.max(0, (db.users[ti].followers || 0) - 1);
  }
}

/** Public profile with follower/following/post counts + the viewer's follow state (modern UI). */
app.get('/api/users/:username', optionalAuthMiddleware, async (req, res) => {
  try {
    const username = String(req.params.username || '').trim().replace(/^@/, '');
    if (!username) return res.status(400).json({ message: 'username required' });
    const user = await findUserDocByUsername(username);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(await buildUserProfile(user, req.userId || null));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** A user's posts (newest first), enriched for the modern UI. Returns a KliqPost[]. */
app.get('/api/users/:username/posts', optionalAuthMiddleware, async (req, res) => {
  try {
    const username = String(req.params.username || '').trim().replace(/^@/, '');
    const user = await findUserDocByUsername(username);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const uname = String(user.username || username).toLowerCase();
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));
    const postsCol = await mongo.getCollection('posts');
    let raw;
    if (postsCol) {
      raw = await postsCol
        .find({ $or: [{ author_username: uname }, { author_id: user.id }] })
        .sort({ created_at: -1 })
        .limit(limit)
        .toArray();
    } else {
      raw = db.posts
        .filter(
          (p) =>
            String(p.author_username || '').toLowerCase() === uname || p.author_id === user.id,
        )
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
        .slice(0, limit);
    }
    const enriched = await enrichPosts(raw.map((p) => serializePost(p)), req.userId || null);
    return res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Toggle follow for a user. Returns the updated KliqProfile. */
app.post('/api/users/:username/follow', authMiddleware, writeLimit, async (req, res) => {
  try {
    const followeeUsername = String(req.params.username || '')
      .trim()
      .replace(/^@/, '')
      .toLowerCase();
    if (!followeeUsername) return res.status(400).json({ message: 'username required' });
    const me = req.user;
    if (String(me.username || '').toLowerCase() === followeeUsername) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }
    const followee = await findUserDocByUsername(followeeUsername);
    if (!followee) return res.status(404).json({ message: 'User not found' });

    const followerId = req.userId;
    const already = (await listFollowingUsernames(followerId))
      .map((n) => String(n).toLowerCase())
      .includes(followeeUsername);

    if (already) {
      await applyUnfollow(followerId, followeeUsername, followee);
    } else {
      await applyFollow(me, followerId, followeeUsername, followee);
    }

    const updated = await buildUserProfile(followee, followerId);
    return res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * Optionally-authed feed: personalized when JWT present; anonymous gets global feed.
 * Cold start (follows nobody) falls back to global so new users aren't stuck on empty.
 */
async function handleFeedRequest(req, res) {
  try {
    metricsInc('feed_reads');
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));
    const cursor = req.query.cursor ? String(req.query.cursor) : null;
    const viewerId = getOptionalUserId(req);
    const ttl = feedCacheTtlSec();

    // Personalized feeds stay out of the shared anonymous cache key.
    const cacheable = ttl > 0 && getRedis() && !viewerId;

    if (cacheable) {
      const gen = await getFeedCacheGen();
      const key = feedPageCacheKey(gen, limit, cursor);
      const hit = await cacheGet(key);
      if (hit) {
        try {
          metricsInc('feed_cache_hits');
          res.setHeader('X-Cache', 'HIT');
          return res.json(JSON.parse(hit));
        } catch (_) {
          /* fall through */
        }
      }
      metricsInc('feed_cache_misses');
      res.setHeader('X-Cache', 'MISS');

      const payload = await loadFeedPage(limit, cursor, null);
      await cacheSet(key, JSON.stringify(payload), ttl);
      return res.json(payload);
    }

    res.setHeader('X-Cache', viewerId ? 'PERSONALIZED' : 'BYPASS');
    return res.json(await loadFeedPage(limit, cursor, viewerId));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

app.get('/api/posts', handleFeedRequest);
/** Alias used by the modern UI. Identical personalized/global feed. */
app.get('/api/feed', handleFeedRequest);

/** Media-type inference shared by posts + stories. */
const MEDIA_VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|avi|mkv)(\?|#|$)/i;
function inferMediaType(url, hint) {
  const h = typeof hint === 'string' ? hint.toLowerCase() : '';
  if (h.startsWith('video')) return 'video';
  if (h.startsWith('image')) return 'image';
  return MEDIA_VIDEO_EXT_RE.test(String(url || '')) ? 'video' : 'image';
}

/** Derive a single { mediaUrl, mediaType } from a post's media array/field. */
function derivePostMedia(p) {
  const arr = Array.isArray(p.media) ? p.media : p.media ? [p.media] : [];
  const first = arr[0];
  if (!first) return { mediaUrl: undefined, mediaType: undefined };
  if (typeof first === 'string') return { mediaUrl: first, mediaType: inferMediaType(first) };
  if (typeof first === 'object') {
    const url = first.url || first.src || first.uri || undefined;
    return { mediaUrl: url, mediaType: inferMediaType(url, first.type || first.mediaType) };
  }
  return { mediaUrl: undefined, mediaType: undefined };
}

/** Nested camelCase author object for the modern UI, from flattened author_* fields. */
function postAuthorObject(p) {
  const avatar = p.author_avatar || undefined;
  const displayName = p.author_name || p.author_username || '';
  return {
    id: p.author_id != null ? String(p.author_id) : '',
    username: p.author_username || '',
    displayName,
    name: displayName,
    avatarUrl: avatar,
    avatar,
    verified: !!p.author_verified,
  };
}

/** Likes/comments counts for a post (and whether the viewer liked it). */
async function getPostEngagement(postId, viewerId) {
  const id = String(postId);
  const [likesCol, commentsCol] = await Promise.all([
    mongo.getCollection('likes'),
    mongo.getCollection('comments'),
  ]);
  let likesCount = 0;
  let commentsCount = 0;
  let likedByMe = false;
  if (likesCol) {
    likesCount = await likesCol.countDocuments({ post_id: id });
    if (viewerId) {
      likedByMe = !!(await likesCol.findOne({ post_id: id, user_id: viewerId }));
    }
  } else {
    likesCount = db.likes.filter((l) => l.post_id === id).length;
    if (viewerId) likedByMe = db.likes.some((l) => l.post_id === id && l.user_id === viewerId);
  }
  if (commentsCol) {
    commentsCount = await commentsCol.countDocuments({ post_id: id });
  } else {
    commentsCount = db.comments.filter((c) => c.post_id === id).length;
  }
  return { likesCount, commentsCount, likedByMe };
}

/** Attach engagement counts + nested author to serialized posts (for the modern UI). */
async function enrichPosts(posts, viewerId) {
  return Promise.all(
    posts.map(async (p) => {
      const eng = await getPostEngagement(String(p.id), viewerId);
      const { mediaUrl, mediaType } = derivePostMedia(p);
      return {
        ...p,
        author: postAuthorObject(p),
        // camelCase aliases for the modern (KliqPost) UI contract; snake_case kept for back-compat.
        text: p.text != null ? p.text : (p.content || ''),
        createdAt: p.createdAt || p.created_at || new Date().toISOString(),
        mediaUrl,
        mediaType,
        likesCount: eng.likesCount,
        commentsCount: eng.commentsCount,
        sharesCount: Number(p.sharesCount || p.shares_count || p.shares || 0),
        likedByMe: eng.likedByMe,
      };
    }),
  );
}

async function loadFeedPage(limit, cursor, viewerId) {
  const postsCol = await mongo.getCollection('posts');

  let followedIds = null; // null = no personalization (global feed)
  if (viewerId) {
    const followsCol = await mongo.getCollection('follows');
    let followedUsernames = [];
    if (followsCol) {
      const rows = await followsCol.find({ follower_id: viewerId }).toArray();
      followedUsernames = rows.map((r) => r.followee_username).filter(Boolean);
    } else {
      followedUsernames = db.follows
        .filter((f) => f.follower_id === viewerId)
        .map((f) => f.followee_username);
    }
    // Cold start: follow nobody → global feed until they follow someone.
    followedIds = followedUsernames.length ? followedUsernames : null;
  }

  if (postsCol) {
    const query = {};
    if (cursor) query.created_at = { $lt: cursor };
    if (followedIds) {
      query.$or = [
        { author_username: { $in: followedIds } },
        { author_id: viewerId },
      ];
    }
    const fetchSize = Math.min(200, limit * 5);
    const raw = await postsCol.find(query).sort({ created_at: -1 }).limit(fetchSize).toArray();
    const now = Date.now();
    const ranked = raw
      .map((p) => ({ post: p, score: scorePost(p, now) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((r) => serializePost(r.post));
    const nextCursor = raw.length === fetchSize ? raw[raw.length - 1].created_at : null;
    const enriched = await enrichPosts(ranked, viewerId);
    return { posts: enriched, items: enriched, nextCursor };
  }

  let pool = [...db.posts];
  if (followedIds) {
    pool = pool.filter(
      (p) => followedIds.includes(p.author_username) || p.author_id === viewerId,
    );
  }
  if (cursor) pool = pool.filter((p) => String(p.created_at) < cursor);
  const now = Date.now();
  const items = pool
    .map((p) => ({ post: p, score: scorePost(p, now) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => serializePost(r.post));
  const nextCursor = items.length ? items[items.length - 1].created_at : null;
  const enriched = await enrichPosts(items, viewerId);
  return { posts: enriched, items: enriched, nextCursor };
}

app.post('/api/posts', authMiddleware, writeLimit, async (req, res) => {
  try {
    const { content = '', media = [], visibility = 'public' } = req.body || {};
    const post = {
      id: crypto.randomUUID(),
      content: String(content || ''),
      media: Array.isArray(media) ? media : [],
      visibility,
      created_at: new Date().toISOString(),
      author_id: req.user.id,
      author_email: req.user.email,
      author_name: req.user.name || req.user.full_name,
      author_username: req.user.username || (req.user.email || '').split('@')[0] || 'user',
      author_avatar: req.user.avatar || null,
      author_verified: !!req.user.verified,
    };

    // Index for fast, typo-tolerant search (best-effort; no-op when Typesense is off).
    void typesenseSearch.indexPost(post);

    const postsCol = await mongo.getCollection('posts');
    if (postsCol) {
      await postsCol.insertOne(post);
      db.posts.unshift(post);
      metricsInc('posts_created');
      await invalidateFeedCache();
      const [enriched] = await enrichPosts([serializePost(post)], req.user.id);
      res.json(enriched);
      await notifyFollowersOfNewPost(post);
      return;
    }

    db.posts.unshift(post);
    metricsInc('posts_created');
    await invalidateFeedCache();
    const [enriched] = await enrichPosts([serializePost(post)], req.user.id);
    res.json(enriched);
    await notifyFollowersOfNewPost(post);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Fire-and-forget notification fanout after the response is sent. */
async function notifyFollowersOfNewPost(post) {
  try {
    const followsCol = await mongo.getCollection('follows');
    let followerIds = [];
    if (followsCol) {
      const rows = await followsCol.find({ followee_username: post.author_username }).toArray();
      followerIds = rows.map((r) => r.follower_id).filter(Boolean);
    } else {
      followerIds = db.follows
        .filter((f) => f.followee_username === post.author_username)
        .map((f) => f.follower_id);
    }
    if (!followerIds.length) return;
    emitToUsers(followerIds, 'notification:new', {
      type: 'new_post',
      postId: post.id,
      authorUsername: post.author_username,
      authorName: post.author_name,
      created_at: post.created_at,
    });
  } catch (err) {
    console.warn('notifyFollowersOfNewPost failed (non-fatal):', err.message);
  }
}

/** ---- Video/voice call signaling + push device registry (before /api/:entity wildcard) ---- */

app.post('/api/push/register', authMiddleware, async (req, res) => {
  const { token, platform } = req.body || {};
  const r = await callsAndPush.registerPushToken(req.user.id, token, platform);
  if (!r.ok) return res.status(400).json({ message: 'Invalid token' });
  res.json({ ok: true });
});

app.delete('/api/push/register', authMiddleware, async (req, res) => {
  const token = req.body?.token || req.query?.token;
  await callsAndPush.removePushToken(req.user.id, token);
  res.json({ ok: true });
});

app.post('/api/calls/invite', authMiddleware, async (req, res) => {
  try {
    const { calleeUsername, calleeUserId, channelName } = req.body || {};
    let callee = null;
    if (calleeUserId) {
      callee = await findUserDocById(calleeUserId);
    } else if (calleeUsername) {
      callee = await findUserDocByUsername(calleeUsername);
    }
    const callerName = req.user.name || req.user.full_name || req.user.username || 'Someone';
    const calleeKey = String(calleeUsername || callee?.username || '')
      .trim()
      .toLowerCase()
      .replace(/^@/, '');

    if (!callee) {
      if (!calleeKey) {
        return res.status(400).json({ message: 'Username required' });
      }
      const roomChannel =
        channelName && String(channelName).trim()
          ? String(channelName).trim().slice(0, 128)
          : callsAndPush.buildDeterministicCallChannel(req.user.id, calleeKey);
      return res.json({
        callId: null,
        channelName: roomChannel,
        callee: { id: null, username: calleeKey },
        push: { sent: 0, skipped: 'callee_not_registered' },
        inviteOnly: true,
      });
    }
    if (callee.id === req.user.id) {
      return res.status(400).json({ message: 'Cannot call yourself' });
    }
    const invite = await callsAndPush.createInvite({
      callerId: req.user.id,
      callerName,
      calleeId: callee.id,
      channelName,
    });
    const pushResult = await callsAndPush.notifyIncomingCall(callee.id, {
      callerName,
      channelName: invite.channelName,
      callId: invite.callId,
    });
    res.json({
      callId: invite.callId,
      channelName: invite.channelName,
      callee: { id: callee.id, username: callee.username, name: callee.name || callee.full_name },
      push: pushResult,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/calls/incoming', authMiddleware, async (req, res) => {
  const incoming = await callsAndPush.getIncomingForCallee(req.user.id);
  res.json({ incoming });
});

app.post('/api/calls/:callId/accept', authMiddleware, async (req, res) => {
  const result = await callsAndPush.acceptInvite(req.params.callId, req.user.id);
  if (!result.ok) {
    const status = result.error === 'forbidden' ? 403 : 404;
    return res.status(status).json({ message: 'Call not available' });
  }
  res.json({
    ok: true,
    channelName: result.call.channelName,
    callId: result.call.callId,
  });
});

app.post('/api/calls/:callId/decline', authMiddleware, async (req, res) => {
  const result = await callsAndPush.declineInvite(req.params.callId, req.user.id);
  if (!result.ok) {
    const status = result.error === 'forbidden' ? 403 : 404;
    return res.status(status).json({ message: 'Call not available' });
  }
  res.json({ ok: true });
});

app.post('/api/calls/:callId/end', authMiddleware, async (req, res) => {
  const result = await callsAndPush.endInvite(req.params.callId, req.user.id);
  if (!result.ok) {
    const status = result.error === 'forbidden' ? 403 : 404;
    return res.status(status).json({ message: 'Call not found' });
  }
  res.json({ ok: true });
});

/** Direct messages (Mongo-backed). Registered before /api/:entity so "messages" is not the generic CRUD. */
app.get('/api/messages/threads', authMiddleware, async (req, res) => {
  try {
    const threads = await messagesStore.listThreads(
      req.userId,
      req.user.username,
      findUserDocByUsername,
    );
    res.json({ threads });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/messages/with/:username', authMiddleware, async (req, res) => {
  try {
    const peerUsername = String(req.params.username || '').trim().replace(/^@/, '');
    const peer = await findUserDocByUsername(peerUsername);
    if (!peer) return res.status(404).json({ message: 'User not found' });
    const messages = await messagesStore.listThreadMessages(req.userId, peer.username, {
      limit: Number(req.query.limit) || 100,
    });
    await messagesStore.markThreadRead(req.userId, peer.username);
    res.json({
      messages,
      peer: {
        id: peer.id,
        username: peer.username,
        name: peer.name || peer.full_name || peer.username,
        avatar: peer.avatar || '',
      },
    });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.post('/api/messages/with/:username/read', authMiddleware, async (req, res) => {
  try {
    const peerUsername = String(req.params.username || '').trim().replace(/^@/, '');
    const result = await messagesStore.markThreadRead(req.userId, peerUsername);
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/messages', authMiddleware, writeLimit, async (req, res) => {
  try {
    const toUsername = String(req.body?.toUsername || req.body?.username || '')
      .trim()
      .replace(/^@/, '');
    if (!toUsername) return res.status(400).json({ message: 'toUsername is required' });
    const recipient = await findUserDocByUsername(toUsername);
    if (!recipient) return res.status(404).json({ message: 'User not found' });
    const message = await messagesStore.sendDirectMessage({
      sender: req.user,
      recipient,
      text: req.body?.text || req.body?.message || '',
    });
    res.status(201).json({ message });

    // Real-time push — recipient sees it instantly if online, on any Railway replica.
    emitToUser(recipient.id, 'message:new', message);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

/** Creator Studio — analytics, CRM, revenue */
app.get('/api/studio/analytics', authMiddleware, async (req, res) => {
  try {
    const data = await studioAnalytics.getCreatorAnalytics(req.user);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/studio/audience', authMiddleware, async (req, res) => {
  try {
    const data = await studioAnalytics.getCreatorAudience(req.user);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/studio/crm', authMiddleware, async (req, res) => {
  try {
    const data = await studioAnalytics.getCreatorCrm(req.user);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/studio/revenue', authMiddleware, async (req, res) => {
  try {
    const data = await studioAnalytics.getCreatorRevenue(req.user);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** AI creator tools (server-side; rate-limited daily) */
app.get('/api/ai/usage', authMiddleware, async (req, res) => {
  try {
    res.json(await aiAssist.getAiUsage(req.userId));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/ai/suggest-bio', authMiddleware, writeLimit, async (req, res) => {
  try {
    const out = await aiAssist.suggestBio({
      userId: req.userId,
      name: req.body?.name || req.user.name,
      username: req.body?.username || req.user.username,
      currentBio: req.body?.currentBio || req.user.bio,
    });
    res.json(out);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.post('/api/ai/suggest-caption', authMiddleware, writeLimit, async (req, res) => {
  try {
    const out = await aiAssist.suggestCaption({
      userId: req.userId,
      topic: req.body?.topic || req.body?.prompt,
      tone: req.body?.tone,
    });
    res.json(out);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.post('/api/ai/suggest-hashtags', authMiddleware, writeLimit, async (req, res) => {
  try {
    const out = await aiAssist.suggestHashtags({
      userId: req.userId,
      topic: req.body?.topic || req.body?.prompt,
    });
    res.json(out);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

/** Live gifts + wallet */
app.get('/api/gifts/catalog', (_req, res) => {
  res.json({
    gifts: giftsStore.catalog(),
    stripeEnabled: stripeCoins.stripeEnabled(),
    coinPacks: stripeCoins.packs(),
  });
});

app.get('/api/gifts/coin-packs', (_req, res) => {
  res.json({
    packs: stripeCoins.packs(),
    stripeEnabled: stripeCoins.stripeEnabled(),
  });
});

app.post('/api/gifts/checkout', authMiddleware, writeLimit, async (req, res) => {
  try {
    const packId = String(req.body?.packId || '').trim();
    const base = String(FRONTEND_URL || 'https://kliq365.com').replace(/\/$/, '');
    const out = await stripeCoins.createCoinCheckout({
      userId: req.userId,
      email: req.user.email,
      packId,
      successUrl: `${base}/studio/revenue?coins=success`,
      cancelUrl: `${base}/studio/revenue?coins=cancel`,
    });
    res.json(out);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.get('/api/gifts/wallet', authMiddleware, async (req, res) => {
  try {
    const wallet = await giftsStore.getWallet(req.userId);
    res.json(wallet);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/gifts/claim-daily', authMiddleware, async (req, res) => {
  try {
    const out = await giftsStore.claimDailyCheers(req.userId);
    res.json(out);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.get('/api/gifts/channel/:channel', authMiddleware, async (req, res) => {
  try {
    const gifts = await giftsStore.listRecentGiftsForChannel(req.params.channel);
    res.json({ gifts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/gifts/send', authMiddleware, writeLimit, async (req, res) => {
  try {
    const toUsername = String(req.body?.toUsername || '')
      .trim()
      .replace(/^@/, '');
    const giftId = String(req.body?.giftId || '').trim();
    const channel = String(req.body?.channel || '').trim();
    if (!toUsername || !giftId) {
      return res.status(400).json({ message: 'toUsername and giftId are required' });
    }
    const recipient = await findUserDocByUsername(toUsername);
    if (!recipient) return res.status(404).json({ message: 'Recipient not found' });
    const out = await giftsStore.sendGift({
      sender: req.user,
      recipient,
      giftId,
      channel,
    });
    res.status(201).json(out);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

/** ---- Post engagement: likes + comments (modern UI contract) ---- */

async function findPostById(postId) {
  const id = String(postId || '');
  if (!id) return null;
  const postsCol = await mongo.getCollection('posts');
  if (postsCol) return postsCol.findOne({ id });
  return db.posts.find((p) => String(p.id) === id) || null;
}

/** Serialize a comment for the modern UI (nested author + both camel/snake keys). */
function serializeComment(c) {
  const avatar = c.author_avatar || undefined;
  const displayName = c.author_name || c.author_username || '';
  const text = c.content || c.text || '';
  return {
    id: String(c.id),
    postId: c.post_id,
    post_id: c.post_id,
    author: {
      id: c.author_id != null ? String(c.author_id) : '',
      username: c.author_username || '',
      displayName,
      name: displayName,
      avatarUrl: avatar,
      avatar,
      verified: !!c.author_verified,
    },
    author_id: c.author_id,
    author_username: c.author_username,
    author_name: c.author_name,
    author_avatar: c.author_avatar,
    text,
    content: text,
    createdAt: c.created_at,
    created_at: c.created_at,
    likesCount: Number(c.likesCount || c.likes_count || 0),
  };
}

/** Toggle like on a post. Returns the new like state + count. */
app.post('/api/posts/:id/like', authMiddleware, writeLimit, async (req, res) => {
  try {
    const postId = String(req.params.id);
    const post = await findPostById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    const userId = req.user.id;

    const likesCol = await mongo.getCollection('likes');
    let liked;
    if (likesCol) {
      const existing = await likesCol.findOne({ post_id: postId, user_id: userId });
      if (existing) {
        await likesCol.deleteOne({ _id: existing._id });
        liked = false;
      } else {
        await likesCol.insertOne({
          post_id: postId,
          user_id: userId,
          created_at: new Date().toISOString(),
        });
        liked = true;
      }
    } else {
      const idx = db.likes.findIndex((l) => l.post_id === postId && l.user_id === userId);
      if (idx !== -1) {
        db.likes.splice(idx, 1);
        liked = false;
      } else {
        db.likes.push({ post_id: postId, user_id: userId, created_at: new Date().toISOString() });
        liked = true;
      }
    }

    const eng = await getPostEngagement(postId, userId);
    await invalidateFeedCache();

    if (liked && post.author_id && post.author_id !== userId) {
      try {
        emitToUser(post.author_id, 'notification:new', {
          id: crypto.randomUUID(),
          type: 'like',
          post_id: postId,
          from_user_id: userId,
          from_username: req.user.username,
          message: `@${req.user.username || 'someone'} liked your post`,
          created_at: new Date().toISOString(),
          read: false,
        });
      } catch (_) {
        /* ignore */
      }
    }

    // Return the full enriched post (KliqPost) so modern clients can replace
    // their post object, while keeping the legacy flags for existing callers.
    const [enrichedPost] = await enrichPosts([serializePost(post)], userId);
    return res.json({
      ...enrichedPost,
      ok: true,
      liked,
      likedByMe: liked,
      likesCount: eng.likesCount,
      likes_count: eng.likesCount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** List comments for a post (oldest first). */
app.get('/api/posts/:id/comments', async (req, res) => {
  try {
    const postId = String(req.params.id);
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 100));
    const commentsCol = await mongo.getCollection('comments');
    let rows;
    if (commentsCol) {
      rows = await commentsCol
        .find({ post_id: postId })
        .sort({ created_at: 1 })
        .limit(limit)
        .toArray();
    } else {
      rows = db.comments
        .filter((c) => c.post_id === postId)
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
        .slice(0, limit);
    }
    const comments = rows.map(serializeComment);
    return res.json({ comments, items: comments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Add a comment to a post. */
app.post('/api/posts/:id/comments', authMiddleware, writeLimit, async (req, res) => {
  try {
    const postId = String(req.params.id);
    const text = String(req.body?.text || req.body?.content || '').trim();
    if (!text) return res.status(400).json({ message: 'Comment text is required' });
    const post = await findPostById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = {
      id: crypto.randomUUID(),
      post_id: postId,
      content: text,
      author_id: req.user.id,
      author_username: req.user.username || (req.user.email || '').split('@')[0] || 'user',
      author_name: req.user.name || req.user.full_name || req.user.username,
      author_avatar: req.user.avatar || null,
      author_verified: !!req.user.verified,
      created_at: new Date().toISOString(),
      likesCount: 0,
    };

    const commentsCol = await mongo.getCollection('comments');
    if (commentsCol) await commentsCol.insertOne(comment);
    db.comments.push(comment);
    await invalidateFeedCache();

    if (post.author_id && post.author_id !== req.user.id) {
      try {
        emitToUser(post.author_id, 'notification:new', {
          id: crypto.randomUUID(),
          type: 'comment',
          post_id: postId,
          from_user_id: req.user.id,
          from_username: req.user.username,
          message: `@${req.user.username || 'someone'} commented on your post`,
          created_at: new Date().toISOString(),
          read: false,
        });
      } catch (_) {
        /* ignore */
      }
    }

    return res.status(201).json({ comment: serializeComment(comment) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** ---- Stories: 24h ephemeral media (modern UI contract) ---- */

const STORY_TTL_MS = 24 * 60 * 60 * 1000;
const STORY_UPLOAD_MAX_BYTES = 50 * 1024 * 1024;

/** Multer for story uploads — accepts images and common video formats. */
const storyUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname) || '';
      cb(null, 'story-' + Date.now() + '-' + Math.round(Math.random() * 1e9) + ext);
    },
  }),
  limits: { fileSize: STORY_UPLOAD_MAX_BYTES },
  fileFilter: (req, file, cb) => {
    const ok = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime|ogg))$/i.test(
      file.mimetype || '',
    );
    if (ok) cb(null, true);
    else cb(new Error('Only image (JPEG, PNG, WebP, GIF) or video (MP4, WebM, MOV, OGG) files are allowed'));
  },
});

async function findStoryById(id) {
  const sid = String(id || '');
  if (!sid) return null;
  const storiesCol = await mongo.getCollection('stories');
  if (storiesCol) return storiesCol.findOne({ id: sid });
  return db.stories.find((s) => String(s.id) === sid) || null;
}

/** Serialize a story for the modern UI (nested author + both camel/snake keys). */
function serializeStory(s, viewedByMe) {
  const avatar = s.author_avatar || undefined;
  const displayName = s.author_name || s.author_username || '';
  return {
    id: String(s.id),
    author: {
      id: s.author_id != null ? String(s.author_id) : '',
      username: s.author_username || '',
      displayName,
      name: displayName,
      avatarUrl: avatar,
      avatar,
      verified: !!s.author_verified,
    },
    author_id: s.author_id,
    author_username: s.author_username,
    author_name: s.author_name,
    author_avatar: s.author_avatar,
    mediaUrl: s.media_url,
    media_url: s.media_url,
    mediaType: s.media_type,
    media_type: s.media_type,
    caption: s.caption || undefined,
    createdAt: s.created_at,
    created_at: s.created_at,
    expiresAt: s.expires_at,
    expires_at: s.expires_at,
    viewedByMe: !!viewedByMe,
  };
}

/** Active (non-expired) stories, newest first, with the viewer's viewed state. Returns KliqStory[]. */
app.get('/api/stories', optionalAuthMiddleware, async (req, res) => {
  try {
    const nowIso = new Date().toISOString();
    const viewerId = req.userId || null;
    const storiesCol = await mongo.getCollection('stories');
    let rows;
    if (storiesCol) {
      rows = await storiesCol
        .find({ expires_at: { $gt: nowIso } })
        .sort({ created_at: -1 })
        .toArray();
    } else {
      const now = Date.now();
      rows = db.stories
        .filter((s) => new Date(s.expires_at).getTime() > now)
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    }

    let viewedSet = new Set();
    if (viewerId) {
      const viewsCol = await mongo.getCollection('story_views');
      if (viewsCol) {
        const vs = await viewsCol.find({ user_id: viewerId }).toArray();
        viewedSet = new Set(vs.map((v) => String(v.story_id)));
      } else {
        viewedSet = new Set(
          db.storyViews.filter((v) => v.user_id === viewerId).map((v) => String(v.story_id)),
        );
      }
    }

    const stories = rows.map((s) => serializeStory(s, viewedSet.has(String(s.id))));
    return res.json(stories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * Create a story (expires 24h after creation). Accepts either:
 *   - multipart/form-data with a `media` file (image or video) + optional `caption`, or
 *   - JSON `{ mediaUrl, caption }`.
 * Returns the created story (KliqStory shape).
 */
app.post(
  '/api/stories',
  authMiddleware,
  writeLimit,
  (req, res, next) => {
    storyUpload.single('media')(req, res, (err) => {
      if (err) return res.status(400).json({ message: err.message || 'Upload failed' });
      next();
    });
  },
  async (req, res) => {
    try {
      let mediaUrl = String(req.body?.mediaUrl || req.body?.media_url || req.body?.media || '').trim();
      let mediaTypeHint = req.body?.mediaType || req.body?.media_type;

      if (req.file) {
        let fileForUpload = req.file;
        if (/^image\//i.test(req.file.mimetype || '')) {
          try {
            const optimized = await optimizeImageFile(req.file.path, req.file.mimetype);
            fileForUpload = {
              ...req.file,
              filename: optimized.filename,
              path: optimized.filepath,
              mimetype: optimized.mimetype,
            };
          } catch (optErr) {
            console.warn('Story image optimize skipped:', optErr?.message || optErr);
          }
        }
        const base = req.protocol + '://' + req.get('host');
        const out = await uploadLocalFileToBlobOrDisk(fileForUpload, { reqBaseUrl: base });
        mediaUrl = out.url || out.file_url || mediaUrl;
        mediaTypeHint = mediaTypeHint || req.file.mimetype;
      }

      if (!mediaUrl) {
        return res
          .status(400)
          .json({ message: 'A media file (field "media") or mediaUrl is required' });
      }

      const mediaType = inferMediaType(mediaUrl, mediaTypeHint);
      const caption = req.body?.caption != null ? String(req.body.caption) : null;
      const now = new Date();
      const story = {
        id: crypto.randomUUID(),
        author_id: req.user.id,
        author_username: req.user.username || (req.user.email || '').split('@')[0] || 'user',
        author_name: req.user.name || req.user.full_name || req.user.username,
        author_avatar: req.user.avatar || null,
        author_verified: !!req.user.verified,
        media_url: mediaUrl,
        media_type: mediaType,
        caption,
        created_at: now.toISOString(),
        expires_at: new Date(now.getTime() + STORY_TTL_MS).toISOString(),
      };
      const storiesCol = await mongo.getCollection('stories');
      if (storiesCol) await storiesCol.insertOne(story);
      db.stories.push(story);
      return res.status(201).json(serializeStory(story, false));
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  },
);

/** Mark a story as viewed by the current user. */
app.post('/api/stories/:id/view', authMiddleware, async (req, res) => {
  try {
    const storyId = String(req.params.id);
    const story = await findStoryById(storyId);
    if (!story) return res.status(404).json({ message: 'Story not found' });
    const userId = req.user.id;
    const viewsCol = await mongo.getCollection('story_views');
    if (viewsCol) {
      const existing = await viewsCol.findOne({ story_id: storyId, user_id: userId });
      if (!existing) {
        await viewsCol.insertOne({
          story_id: storyId,
          user_id: userId,
          created_at: new Date().toISOString(),
        });
      }
    } else if (!db.storyViews.some((v) => v.story_id === storyId && v.user_id === userId)) {
      db.storyViews.push({ story_id: storyId, user_id: userId, created_at: new Date().toISOString() });
    }
    return res.json(serializeStory(story, true));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** ---- Communities ("Kliqs") — topic-based groups (modern UI contract) ---- */

function moderatorSummary(u) {
  const avatar = u.avatar || u.avatarUrl || undefined;
  const displayName = u.name || u.displayName || u.username || '';
  return {
    id: u.id != null ? String(u.id) : '',
    username: u.username || '',
    displayName,
    avatarUrl: avatar,
    verified: !!u.verified,
  };
}

/** Default communities seeded when none exist (dev + first boot). */
function defaultCommunities() {
  const mod = (username, name) => ({ id: username, username, name, verified: true, avatar: null });
  return [
    { id: 'c1', slug: 'creators-lab', name: 'Creators Lab', description: 'Grow your creator career with tips, feedback, and collabs.', category: 'Creators', coverUrl: 'https://picsum.photos/seed/kliq-creators/800/350', membersCount: 12400, postsToday: 86, isPrivate: false, moderators: [mod('studio155th', 'Studio 155th')] },
    { id: 'c2', slug: 'street-photo', name: 'Street Photography', description: 'Candid shots and stories from the street.', category: 'Photo', coverUrl: 'https://picsum.photos/seed/kliq-photo/800/350', membersCount: 8300, postsToday: 41, isPrivate: false, moderators: [mod('harveyillnois', 'Developer')] },
    { id: 'c3', slug: 'live-gaming', name: 'Live Gaming', description: 'Streamers, clips, and squad-ups.', category: 'Gaming', coverUrl: 'https://picsum.photos/seed/kliq-gaming/800/350', membersCount: 20100, postsToday: 152, isPrivate: false, moderators: [mod('studio155th', 'Studio 155th')] },
    { id: 'c4', slug: 'music-makers', name: 'Music Makers', description: 'Producers, artists, and beat swaps.', category: 'Music', coverUrl: 'https://picsum.photos/seed/kliq-music/800/350', membersCount: 15600, postsToday: 63, isPrivate: false, moderators: [mod('harveyillnois', 'Developer')] },
    { id: 'c5', slug: 'foodies', name: 'Foodies', description: 'Recipes, reviews, and food photography.', category: 'Lifestyle', coverUrl: 'https://picsum.photos/seed/kliq-food/800/350', membersCount: 9800, postsToday: 37, isPrivate: false, moderators: [mod('studio155th', 'Studio 155th')] },
    { id: 'c6', slug: 'founders-inner-circle', name: 'Founders Inner Circle', description: 'Private space for founders building in public.', category: 'Business', coverUrl: 'https://picsum.photos/seed/kliq-founders/800/350', membersCount: 1200, postsToday: 12, isPrivate: true, moderators: [mod('studio155th', 'Studio 155th')] },
  ];
}

async function seedCommunitiesIfEmpty() {
  const col = await mongo.getCollection('communities');
  if (col) {
    const count = await col.countDocuments().catch(() => 0);
    if (count === 0) {
      try {
        await col.insertMany(defaultCommunities());
      } catch (_) {
        /* ignore */
      }
    }
    const all = await col.find({}).toArray();
    db.communities = all;
  } else if (db.communities.length === 0) {
    db.communities = defaultCommunities();
  }
}

async function listCommunities() {
  const col = await mongo.getCollection('communities');
  if (col) return col.find({}).toArray();
  return db.communities;
}

async function findCommunityBySlug(slug) {
  const s = String(slug || '').toLowerCase();
  const col = await mongo.getCollection('communities');
  if (col) return col.findOne({ slug: s });
  return db.communities.find((c) => String(c.slug).toLowerCase() === s) || null;
}

async function viewerJoinedSlugs(viewerId) {
  if (!viewerId) return new Set();
  const col = await mongo.getCollection('community_members');
  if (col) {
    const rows = await col.find({ user_id: viewerId }).toArray();
    return new Set(rows.map((r) => String(r.slug)));
  }
  return new Set(db.communityMembers.filter((m) => m.user_id === viewerId).map((m) => String(m.slug)));
}

function serializeCommunity(c, joined) {
  return {
    id: String(c.id),
    slug: c.slug,
    name: c.name,
    description: c.description || '',
    category: c.category || 'General',
    coverUrl: c.coverUrl || c.cover_url || '',
    membersCount: Number(c.membersCount ?? c.members_count ?? 0),
    postsToday: Number(c.postsToday ?? c.posts_today ?? 0),
    isPrivate: !!(c.isPrivate ?? c.is_private),
    joined: !!joined,
    moderators: Array.isArray(c.moderators) ? c.moderators.map(moderatorSummary) : [],
  };
}

/** List communities, optionally filtered by category. `joined` is per-viewer. */
app.get('/api/communities', optionalAuthMiddleware, async (req, res) => {
  try {
    const category = String(req.query.category || '').trim();
    const viewerId = req.userId || null;
    const [all, joinedSet] = await Promise.all([listCommunities(), viewerJoinedSlugs(viewerId)]);
    const filtered =
      category && category.toLowerCase() !== 'all'
        ? all.filter((c) => String(c.category || '').toLowerCase() === category.toLowerCase())
        : all;
    return res.json(filtered.map((c) => serializeCommunity(c, joinedSet.has(String(c.slug)))));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Toggle join/leave a community. Returns the updated community. */
app.post('/api/communities/:slug/join', authMiddleware, writeLimit, async (req, res) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const community = await findCommunityBySlug(slug);
    if (!community) return res.status(404).json({ message: 'Community not found' });
    const userId = req.user.id;

    const membersCol = await mongo.getCollection('community_members');
    const communitiesCol = await mongo.getCollection('communities');
    let joined;
    if (membersCol) {
      const existing = await membersCol.findOne({ slug, user_id: userId });
      if (existing) {
        await membersCol.deleteOne({ _id: existing._id });
        joined = false;
      } else {
        await membersCol.insertOne({ slug, user_id: userId, created_at: new Date().toISOString() });
        joined = true;
      }
      if (communitiesCol) {
        await communitiesCol.updateOne({ slug }, { $inc: { membersCount: joined ? 1 : -1 } });
      }
    } else {
      const idx = db.communityMembers.findIndex((m) => m.slug === slug && m.user_id === userId);
      if (idx !== -1) {
        db.communityMembers.splice(idx, 1);
        joined = false;
      } else {
        db.communityMembers.push({ slug, user_id: userId, created_at: new Date().toISOString() });
        joined = true;
      }
      const mem = db.communities.find((c) => String(c.slug).toLowerCase() === slug);
      if (mem) mem.membersCount = Math.max(0, Number(mem.membersCount || 0) + (joined ? 1 : -1));
    }

    const updated = await findCommunityBySlug(slug);
    return res.json(serializeCommunity(updated, joined));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Posts for a community. Posts tagged with community_slug when present, else recent feed. */
app.get('/api/communities/:slug/posts', optionalAuthMiddleware, async (req, res) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const community = await findCommunityBySlug(slug);
    if (!community) return res.status(404).json({ message: 'Community not found' });
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));
    const viewerId = req.userId || null;
    const postsCol = await mongo.getCollection('posts');
    let raw;
    if (postsCol) {
      const tagged = await postsCol
        .find({ community_slug: slug })
        .sort({ created_at: -1 })
        .limit(limit)
        .toArray();
      raw = tagged.length
        ? tagged
        : await postsCol.find({}).sort({ created_at: -1 }).limit(limit).toArray();
    } else {
      const tagged = db.posts.filter((p) => String(p.community_slug || '').toLowerCase() === slug);
      raw = (tagged.length ? tagged : [...db.posts])
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
        .slice(0, limit);
    }
    const enriched = await enrichPosts(raw.map((p) => serializePost(p)), viewerId);
    return res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** ---- Monetization / Earn: tiers, subscriptions, tips, payouts (real records) ----
 * Ported from the Postgres reference to this Mongo-backed API. Amounts are in cents.
 * Balance = tips received + active-subscription revenue − payouts (pending|paid).
 * Payment provider hooks are marked "[PAYMENT PROVIDER HOOK]" — cash-out records a
 * pending payout; no real money moves until Stripe (Checkout/Connect) is wired in.
 */

async function sumTipsToUser(userId) {
  const c = await mongo.getCollection('tips');
  const rows = c ? await c.find({ to_user: userId }).toArray() : db.tips.filter((t) => t.to_user === userId);
  return rows.reduce((s, r) => s + Number(r.amount_cents || 0), 0);
}

async function listTiersByCreator(creatorId) {
  const c = await mongo.getCollection('subscription_tiers');
  return c ? c.find({ creator_id: creatorId }).toArray() : db.subscriptionTiers.filter((t) => t.creator_id === creatorId);
}

async function getTierById(tierId) {
  const c = await mongo.getCollection('subscription_tiers');
  if (c) return c.findOne({ id: tierId });
  return db.subscriptionTiers.find((t) => String(t.id) === String(tierId)) || null;
}

async function listActiveSubsForCreator(creatorId) {
  const tiers = await listTiersByCreator(creatorId);
  const tierById = new Map(tiers.map((t) => [String(t.id), t]));
  const c = await mongo.getCollection('subscriptions');
  const subs = c ? await c.find({ active: true }).toArray() : db.subscriptions.filter((s) => s.active);
  return subs
    .filter((s) => tierById.has(String(s.tier_id)))
    .map((s) => ({ sub: s, tier: tierById.get(String(s.tier_id)) }));
}

async function sumActiveSubRevenue(creatorId) {
  const rows = await listActiveSubsForCreator(creatorId);
  return rows.reduce((s, r) => s + Number(r.tier?.price_cents || 0), 0);
}

async function sumPayoutsReserved(creatorId) {
  const c = await mongo.getCollection('payouts');
  const rows = c
    ? await c.find({ creator_id: creatorId, status: { $in: ['pending', 'paid'] } }).toArray()
    : db.payouts.filter((p) => p.creator_id === creatorId && ['pending', 'paid'].includes(p.status));
  return rows.reduce((s, p) => s + Number(p.amount_cents || 0), 0);
}

async function computeBalanceCents(userId) {
  const [tips, subs, paid] = await Promise.all([
    sumTipsToUser(userId),
    sumActiveSubRevenue(userId),
    sumPayoutsReserved(userId),
  ]);
  return tips + subs - paid;
}

/** GET creator earnings balance. */
app.get('/api/creator/earnings', authMiddleware, async (req, res) => {
  try {
    const balance = await computeBalanceCents(req.user.id);
    res.json({ balance_cents: balance, currency: 'USD' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** GET the current user's own membership tiers (with member_count + joined). */
app.get('/api/creator/tiers', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const tiers = await listTiersByCreator(uid);
    const subsCol = await mongo.getCollection('subscriptions');
    const out = [];
    for (const t of tiers) {
      let memberCount;
      let joined;
      if (subsCol) {
        memberCount = await subsCol.countDocuments({ tier_id: t.id, active: true });
        joined = !!(await subsCol.findOne({ tier_id: t.id, supporter_id: uid, active: true }));
      } else {
        memberCount = db.subscriptions.filter((s) => String(s.tier_id) === String(t.id) && s.active).length;
        joined = db.subscriptions.some(
          (s) => String(s.tier_id) === String(t.id) && s.supporter_id === uid && s.active,
        );
      }
      out.push({
        id: t.id,
        creator_id: t.creator_id,
        name: t.name,
        price_cents: t.price_cents,
        perks: t.perks ?? null,
        created_at: t.created_at,
        member_count: memberCount,
        joined,
      });
    }
    out.sort((a, b) => a.price_cents - b.price_cents);
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST create a membership tier for the current user. */
app.post('/api/creator/tiers', authMiddleware, writeLimit, async (req, res) => {
  try {
    const { name, price_cents, perks } = req.body || {};
    if (!name || !Number.isInteger(price_cents) || price_cents <= 0) {
      return res.status(400).json({ error: 'name and positive integer price_cents required' });
    }
    const tier = {
      id: crypto.randomUUID(),
      creator_id: req.user.id,
      name: String(name).slice(0, 60),
      price_cents,
      perks: perks || null,
      created_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('subscription_tiers');
    if (c) await c.insertOne(tier);
    db.subscriptionTiers.push(tier);
    res.status(201).json(tier);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST join/leave a tier (toggles active). */
app.post('/api/tiers/:id/subscribe', authMiddleware, writeLimit, async (req, res) => {
  try {
    const tierId = String(req.params.id);
    const tier = await getTierById(tierId);
    if (!tier) return res.status(404).json({ error: 'Tier not found' });
    const supporterId = req.user.id;
    // [PAYMENT PROVIDER HOOK] For paid tiers, charge the supporter via Stripe before activating.
    const c = await mongo.getCollection('subscriptions');
    let joined;
    if (c) {
      const existing = await c.findOne({ tier_id: tierId, supporter_id: supporterId });
      if (existing) {
        joined = !existing.active;
        await c.updateOne({ _id: existing._id }, { $set: { active: joined } });
      } else {
        joined = true;
        await c.insertOne({
          id: crypto.randomUUID(),
          tier_id: tierId,
          supporter_id: supporterId,
          active: true,
          created_at: new Date().toISOString(),
        });
      }
    } else {
      const existing = db.subscriptions.find(
        (s) => String(s.tier_id) === tierId && s.supporter_id === supporterId,
      );
      if (existing) {
        joined = !existing.active;
        existing.active = joined;
      } else {
        joined = true;
        db.subscriptions.push({
          id: crypto.randomUUID(),
          tier_id: tierId,
          supporter_id: supporterId,
          active: true,
          created_at: new Date().toISOString(),
        });
      }
    }
    res.json({ joined });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST send a tip to a creator. */
app.post('/api/creators/:id/tip', authMiddleware, writeLimit, async (req, res) => {
  try {
    const amount = Number(req.body?.amount_cents);
    if (!Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ error: 'positive integer amount_cents required' });
    }
    const toUser = String(req.params.id);
    // [PAYMENT PROVIDER HOOK] Charge the supporter via Stripe here before recording the tip.
    const tip = {
      id: crypto.randomUUID(),
      from_user: req.user.id,
      to_user: toUser,
      amount_cents: amount,
      message: (req.body?.message || '').slice(0, 500) || null,
      created_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('tips');
    if (c) await c.insertOne(tip);
    db.tips.push(tip);
    if (toUser !== req.user.id) {
      try {
        emitToUser(toUser, 'notification:new', {
          id: crypto.randomUUID(),
          type: 'tip',
          from_user_id: req.user.id,
          from_username: req.user.username,
          amount_cents: amount,
          message: `@${req.user.username || 'someone'} tipped you`,
          created_at: new Date().toISOString(),
          read: false,
        });
      } catch (_) {
        /* ignore */
      }
    }
    res.status(201).json(tip);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** GET active supporters (subscribers) of the current user's tiers. */
app.get('/api/creator/supporters', authMiddleware, async (req, res) => {
  try {
    const rows = await listActiveSubsForCreator(req.user.id);
    rows.sort((a, b) => String(b.sub.created_at).localeCompare(String(a.sub.created_at)));
    const out = [];
    for (const { sub, tier } of rows.slice(0, 100)) {
      const u = await findUserDocById(sub.supporter_id);
      out.push({
        id: sub.supporter_id,
        username: u?.username || null,
        avatar_url: u?.avatar || null,
        tier: tier?.name || null,
        created_at: sub.created_at,
      });
    }
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** GET the current user's payout history. */
app.get('/api/creator/payouts', authMiddleware, async (req, res) => {
  try {
    const c = await mongo.getCollection('payouts');
    const rows = c
      ? await c.find({ creator_id: req.user.id }).sort({ created_at: -1 }).limit(50).toArray()
      : db.payouts
          .filter((p) => p.creator_id === req.user.id)
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
          .slice(0, 50);
    res.json(
      rows.map((p) => ({
        id: p.id,
        creator_id: p.creator_id,
        amount_cents: p.amount_cents,
        status: p.status,
        created_at: p.created_at,
      })),
    );
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST request a cash-out. Records a pending payout after a balance check. */
app.post('/api/creator/payouts', authMiddleware, writeLimit, async (req, res) => {
  try {
    const amount = Number(req.body?.amount_cents);
    if (!Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ error: 'positive integer amount_cents required' });
    }
    const balance = await computeBalanceCents(req.user.id);
    if (balance < amount) return res.status(400).json({ error: 'Insufficient balance' });
    // [PAYMENT PROVIDER HOOK] Initiate a real payout via Stripe Connect here.
    const payout = {
      id: crypto.randomUUID(),
      creator_id: req.user.id,
      amount_cents: amount,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('payouts');
    if (c) await c.insertOne(payout);
    db.payouts.push(payout);
    res.status(201).json(payout);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** ---- KliqTube Mux webhook (media host callback) ----
 * Flips a video to "ready" and stores the HLS/MP4/poster URLs + duration once
 * Mux finishes transcoding. Matched by passthrough (video id) or upload_id.
 * The KliqTube routes + Mux helpers live in the PHASE 1 block below.
 * The Mux webhook is registered earlier (raw body + Mux-Signature verification,
 * before express.json) via lib/muxWebhook — see /api/videos/mux/webhook above.
 */

/* =====================================================================
 * PHASE 1 — KliqApp feature ports (Mongo-backed, in-memory fallback).
 * Routes match src/kliqapp/api.ts EXACTLY and return the shapes in
 * src/kliqapp/types.ts. Registered BEFORE the /api/:entity wildcards and
 * before registerGamesRoutes (chess) so they win the match.
 * ===================================================================== */

/** Serialize any user doc into the KliqUser shape the UI expects. */
function kliqUserSummary(u) {
  if (!u) return null;
  const displayName = u.displayName || u.name || u.full_name || u.username || '';
  const avatarUrl = u.avatar || u.avatarUrl || undefined;
  const out = {
    id: u.id != null ? String(u.id) : '',
    username: u.username || '',
    displayName,
    verified: !!u.verified,
  };
  if (avatarUrl) out.avatarUrl = avatarUrl;
  return out;
}

/** Coerce any stored timestamp to an ISO string. */
function toIsoString(v) {
  if (!v) return new Date().toISOString();
  try {
    return new Date(v).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

/* ---------------- Monetization / Earn — /api/monetization ---------------- *
 * Reuses the same collections as the existing /api/creator/* routes
 * (tips, subscription_tiers, subscriptions, payouts) and the balance helpers
 * defined above (computeBalanceCents, sumTipsToUser, sumActiveSubRevenue,
 * listActiveSubsForCreator, listTiersByCreator, getTierById). Amounts in cents.
 * [PAYMENT PROVIDER HOOK] markers denote where Stripe would charge/transfer.
 */

/** GET current user's earnings summary (KliqEarnings). */
app.get('/api/monetization/earnings', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const [tipsCents, subsCents, rawBalance] = await Promise.all([
      sumTipsToUser(uid),
      sumActiveSubRevenue(uid),
      computeBalanceCents(uid),
    ]);
    const salesCents = 0; // No shop-sales store yet; keep the field for the UI.
    const balanceCents = Math.max(0, rawBalance);

    // This-month vs last-month tip revenue (drives monthCents + monthChangePct).
    const tipsC = await mongo.getCollection('tips');
    const tipRows = tipsC
      ? await tipsC.find({ to_user: uid }).toArray()
      : db.tips.filter((t) => t.to_user === uid);
    const now = new Date();
    const startThis = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
    const startLast = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1);
    let thisMonth = 0;
    let lastMonth = 0;
    for (const t of tipRows) {
      const ts = new Date(t.created_at).getTime();
      const amt = Number(t.amount_cents || 0);
      if (ts >= startThis) thisMonth += amt;
      else if (ts >= startLast) lastMonth += amt;
    }
    const monthChangePct =
      lastMonth === 0 ? (thisMonth > 0 ? 100 : 0) : Math.round(((thisMonth - lastMonth) / lastMonth) * 100);
    const payoutDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();

    // Supporters: combine tippers + active subscribers, grouped by user.
    const supportersMap = new Map();
    for (const t of tipRows) {
      const key = String(t.from_user);
      const cur = supportersMap.get(key) || { userId: key, totalCents: 0, since: t.created_at, tierName: 'Tipper' };
      cur.totalCents += Number(t.amount_cents || 0);
      if (String(t.created_at) < String(cur.since)) cur.since = t.created_at;
      supportersMap.set(key, cur);
    }
    const activeSubs = await listActiveSubsForCreator(uid);
    for (const { sub, tier } of activeSubs) {
      const key = String(sub.supporter_id);
      const cur =
        supportersMap.get(key) ||
        { userId: key, totalCents: 0, since: sub.created_at, tierName: tier?.name || 'Supporter' };
      cur.totalCents += Number(tier?.price_cents || 0);
      cur.tierName = tier?.name || cur.tierName;
      if (String(sub.created_at) < String(cur.since)) cur.since = sub.created_at;
      supportersMap.set(key, cur);
    }
    const topSupporters = [...supportersMap.values()].sort((a, b) => b.totalCents - a.totalCents).slice(0, 10);
    const supporters = [];
    for (const s of topSupporters) {
      const u = await findUserDocById(s.userId);
      supporters.push({
        user: kliqUserSummary(u) || { id: String(s.userId), username: '', displayName: '', verified: false },
        totalCents: s.totalCents,
        since: toIsoString(s.since),
        tierName: s.tierName,
      });
    }

    const pc = await mongo.getCollection('payouts');
    const payoutRows = pc
      ? await pc.find({ creator_id: uid }).sort({ created_at: -1 }).limit(12).toArray()
      : db.payouts
          .filter((p) => p.creator_id === uid)
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
          .slice(0, 12);
    const payouts = payoutRows.map((p) => ({
      id: String(p.id),
      label: p.label || `Payout ${String(toIsoString(p.created_at)).slice(0, 10)}`,
      amountCents: Number(p.amount_cents || 0),
      date: toIsoString(p.created_at),
      status: p.status === 'paid' ? 'paid' : 'pending',
    }));

    res.json({
      balanceCents,
      monthCents: thisMonth,
      monthChangePct,
      tipsCents,
      subsCents,
      salesCents,
      payoutDate,
      supporters,
      payouts,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** Serialize a tier doc into the KliqTier shape (per-viewer subscribed flag). */
async function serializeKliqTier(tier, viewerId) {
  const subsCol = await mongo.getCollection('subscriptions');
  let subscribers;
  let subscribed;
  if (subsCol) {
    subscribers = await subsCol.countDocuments({ tier_id: tier.id, active: true });
    subscribed = viewerId
      ? !!(await subsCol.findOne({ tier_id: tier.id, supporter_id: viewerId, active: true }))
      : false;
  } else {
    subscribers = db.subscriptions.filter((s) => String(s.tier_id) === String(tier.id) && s.active).length;
    subscribed = viewerId
      ? db.subscriptions.some((s) => String(s.tier_id) === String(tier.id) && s.supporter_id === viewerId && s.active)
      : false;
  }
  return {
    id: String(tier.id),
    name: tier.name,
    priceCents: Number(tier.price_cents || 0),
    perks: Array.isArray(tier.perks) ? tier.perks : [],
    subscribers: Number(subscribers),
    popular: !!tier.popular,
    subscribed,
  };
}

/** GET membership tiers for a creator (defaults to the current user). */
app.get('/api/monetization/tiers', authMiddleware, async (req, res) => {
  try {
    let creatorId = req.user.id;
    const username = String(req.query.username || '').trim();
    if (username) {
      const creator = await findUserDocByUsername(username);
      if (!creator) return res.status(404).json({ error: 'Creator not found' });
      creatorId = creator.id;
    }
    const tiers = await listTiersByCreator(creatorId);
    const out = [];
    for (const t of tiers) out.push(await serializeKliqTier(t, req.user.id));
    out.sort((a, b) => a.priceCents - b.priceCents);
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST toggle subscription to a tier. Returns the updated KliqTier. */
app.post('/api/monetization/tiers/:id/subscribe', authMiddleware, writeLimit, async (req, res) => {
  try {
    const tierId = String(req.params.id);
    const tier = await getTierById(tierId);
    if (!tier) return res.status(404).json({ error: 'Tier not found' });
    const supporterId = req.user.id;
    // [PAYMENT PROVIDER HOOK] Charge the supporter via Stripe before activating a paid tier.
    const c = await mongo.getCollection('subscriptions');
    if (c) {
      const existing = await c.findOne({ tier_id: tierId, supporter_id: supporterId });
      if (existing) {
        await c.updateOne({ _id: existing._id }, { $set: { active: !existing.active } });
      } else {
        await c.insertOne({
          id: crypto.randomUUID(),
          tier_id: tierId,
          supporter_id: supporterId,
          active: true,
          created_at: new Date().toISOString(),
        });
      }
    } else {
      const existing = db.subscriptions.find(
        (s) => String(s.tier_id) === tierId && s.supporter_id === supporterId,
      );
      if (existing) existing.active = !existing.active;
      else
        db.subscriptions.push({
          id: crypto.randomUUID(),
          tier_id: tierId,
          supporter_id: supporterId,
          active: true,
          created_at: new Date().toISOString(),
        });
    }
    res.json(await serializeKliqTier(tier, supporterId));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST send a tip to a creator by username. Body: { username, amountCents, note? }. */
app.post('/api/monetization/tip', authMiddleware, writeLimit, async (req, res) => {
  try {
    const { username, amountCents, note } = req.body || {};
    const amount = Number(amountCents);
    if (!username || !Number.isInteger(amount) || amount <= 0 || amount > 100000) {
      return res.status(400).json({ error: 'Invalid tip' });
    }
    const creator = await findUserDocByUsername(String(username));
    if (!creator) return res.status(404).json({ error: 'Creator not found' });
    // [PAYMENT PROVIDER HOOK] Charge the supporter via Stripe before recording the tip.
    const tip = {
      id: crypto.randomUUID(),
      from_user: req.user.id,
      to_user: creator.id,
      amount_cents: amount,
      message: note ? String(note).slice(0, 280) : null,
      created_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('tips');
    if (c) await c.insertOne(tip);
    db.tips.push(tip);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST request a payout of the full available balance. */
app.post('/api/monetization/payout', authMiddleware, writeLimit, async (req, res) => {
  try {
    const uid = req.user.id;
    const amountCents = await computeBalanceCents(uid);
    if (amountCents <= 0) return res.status(400).json({ error: 'No balance available' });
    // [PAYMENT PROVIDER HOOK] Initiate a real payout via Stripe Connect here.
    const payout = {
      id: crypto.randomUUID(),
      creator_id: uid,
      amount_cents: amountCents,
      label: `Payout ${new Date().toISOString().slice(0, 10)}`,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('payouts');
    if (c) await c.insertOne(payout);
    db.payouts.push(payout);
    res.json({ ok: true, amountCents });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ---------------- KliqTube — /api/videos, /api/channels ---------------- *
 * Metadata lives in Mongo (videos/video_likes/video_comments/video_views/
 * channel_subs); media + transcoding go to Mux. Mux is gated behind
 * MUX_TOKEN_ID / MUX_TOKEN_SECRET: when unset, POST /api/videos/upload-url
 * still creates the row but returns an empty uploadUrl (uploads can't reach a
 * host until Mux is configured), and finalize marks the row ready in dev.
 */
const MUX_TOKEN_ID = process.env.MUX_TOKEN_ID;
const MUX_TOKEN_SECRET = process.env.MUX_TOKEN_SECRET;
const MUX_WEBHOOK_SECRET = process.env.MUX_WEBHOOK_SIGNING_SECRET || process.env.MUX_WEBHOOK_SECRET;
const muxConfigured = () => Boolean(MUX_TOKEN_ID && MUX_TOKEN_SECRET);

async function muxRequest(pathname, options = {}) {
  const auth = Buffer.from(`${MUX_TOKEN_ID}:${MUX_TOKEN_SECRET}`).toString('base64');
  const resp = await fetch(`https://api.mux.com${pathname}`, {
    ...options,
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const body = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(`Mux ${resp.status}: ${JSON.stringify(body)}`);
  return body.data;
}

async function findVideoById(id) {
  const c = await mongo.getCollection('videos');
  if (c) return c.findOne({ id: String(id) });
  return db.videos.find((v) => String(v.id) === String(id)) || null;
}

async function updateVideo(id, patch) {
  const c = await mongo.getCollection('videos');
  if (c) await c.updateOne({ id: String(id) }, { $set: patch });
  const mem = db.videos.find((v) => String(v.id) === String(id));
  if (mem) Object.assign(mem, patch);
}

async function videoEngagement(videoId, viewerId) {
  const [likesCol, commentsCol] = await Promise.all([
    mongo.getCollection('video_likes'),
    mongo.getCollection('video_comments'),
  ]);
  let likesCount;
  let commentsCount;
  let likedByMe = false;
  if (likesCol) {
    likesCount = await likesCol.countDocuments({ video_id: videoId });
    if (viewerId) likedByMe = !!(await likesCol.findOne({ video_id: videoId, user_id: viewerId }));
  } else {
    likesCount = db.videoLikes.filter((l) => l.video_id === videoId).length;
    if (viewerId) likedByMe = db.videoLikes.some((l) => l.video_id === videoId && l.user_id === viewerId);
  }
  if (commentsCol) commentsCount = await commentsCol.countDocuments({ video_id: videoId });
  else commentsCount = db.videoComments.filter((c) => c.video_id === videoId).length;
  return { likesCount: Number(likesCount || 0), commentsCount: Number(commentsCount || 0), likedByMe };
}

async function serializeVideo(v, viewerId) {
  const eng = await videoEngagement(String(v.id), viewerId);
  const out = {
    id: String(v.id),
    author: v.author || kliqUserSummary({ id: v.author_id, username: v.author_username }),
    title: v.title || '',
    description: v.description || '',
    durationSeconds: Number(v.duration_seconds || 0),
    viewsCount: Number(v.views_count || 0),
    likesCount: eng.likesCount,
    commentsCount: eng.commentsCount,
    createdAt: toIsoString(v.created_at),
    likedByMe: eng.likedByMe,
    status: v.status || 'processing',
    visibility: v.visibility || 'public',
  };
  if (v.hls_url) out.hlsUrl = v.hls_url;
  if (v.mp4_url) out.mp4Url = v.mp4_url;
  if (v.poster_url) out.posterUrl = v.poster_url;
  return out;
}

/** GET video catalogue. Query: q (search), channel (username). */
app.get('/api/videos', optionalAuthMiddleware, async (req, res) => {
  try {
    const viewerId = req.userId || null;
    const search = String(req.query.q || '').trim().toLowerCase();
    const channel = String(req.query.channel || '').trim().toLowerCase();
    const c = await mongo.getCollection('videos');
    let rows = c ? await c.find({}).sort({ created_at: -1 }).limit(200).toArray() : [...db.videos];
    if (!c) rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    rows = rows.filter((v) => {
      if (channel) {
        const un = String(v.author?.username || v.author_username || '').toLowerCase();
        if (un !== channel) return false;
        if ((v.visibility || 'public') === 'private') return false;
      } else if ((v.status || 'processing') !== 'ready' || (v.visibility || 'public') !== 'public') {
        return false;
      }
      if (search) {
        const hay = `${v.title || ''} ${v.description || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });
    const out = [];
    for (const v of rows.slice(0, 60)) out.push(await serializeVideo(v, viewerId));
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** GET a single video. */
app.get('/api/videos/:id', optionalAuthMiddleware, async (req, res) => {
  try {
    const video = await findVideoById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    const viewerId = req.userId || null;
    const authorId = String(video.author?.id || video.author_id || '');
    if ((video.visibility || 'public') === 'private' && authorId !== String(viewerId || ''))
      return res.status(403).json({ error: 'Private video' });
    res.json(await serializeVideo(video, viewerId));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST step 1 of upload — create the row + a signed direct-upload URL (Mux). */
app.post('/api/videos/upload-url', authMiddleware, writeLimit, async (req, res) => {
  try {
    const title = String(req.body?.title || '').trim().slice(0, 140);
    const description = String(req.body?.description || '').slice(0, 5000);
    const visibility = ['public', 'unlisted', 'private'].includes(req.body?.visibility)
      ? req.body.visibility
      : 'public';
    if (!title) return res.status(400).json({ error: 'Title is required' });

    const video = {
      id: crypto.randomUUID(),
      author: kliqUserSummary(req.user),
      author_id: req.user.id,
      author_username: req.user.username || '',
      title,
      description,
      visibility,
      status: 'processing',
      upload_id: null,
      asset_id: null,
      hls_url: null,
      mp4_url: null,
      poster_url: null,
      duration_seconds: 0,
      views_count: 0,
      created_at: new Date().toISOString(),
    };

    let uploadUrl = '';
    let uploadId = '';
    if (muxConfigured()) {
      try {
        const upload = await muxRequest('/video/v1/uploads', {
          method: 'POST',
          body: JSON.stringify({
            cors_origin: req.headers.origin || process.env.APP_ORIGIN || '*',
            new_asset_settings: {
              playback_policy: [visibility === 'private' ? 'signed' : 'public'],
              mp4_support: 'standard',
              passthrough: String(video.id),
            },
          }),
        });
        uploadId = upload.id;
        uploadUrl = upload.url;
        video.upload_id = upload.id;
      } catch (muxErr) {
        return res.status(502).json({ error: `Video host error: ${muxErr.message}` });
      }
    }
    // Mux unset: uploadUrl stays '' — the row exists so the two-step flow is wired,
    // but the browser has no host to PUT to until MUX_TOKEN_ID/SECRET are set.

    const c = await mongo.getCollection('videos');
    if (c) await c.insertOne(video);
    db.videos.push(video);

    res.json({ videoId: String(video.id), uploadId, uploadUrl });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST step 2 of upload — finalize after the browser finished uploading. */
app.post('/api/videos/:id/finalize', authMiddleware, writeLimit, async (req, res) => {
  try {
    const video = await findVideoById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    const authorId = String(video.author?.id || video.author_id || '');
    if (authorId !== String(req.user.id)) return res.status(403).json({ error: 'Not your video' });

    if (muxConfigured() && video.upload_id) {
      // Poll once; the Mux webhook flips status to "ready" when transcoding completes.
      const upload = await muxRequest(`/video/v1/uploads/${video.upload_id}`).catch(() => null);
      if (upload && upload.asset_id) await updateVideo(video.id, { asset_id: upload.asset_id });
    } else if (!muxConfigured() && video.status === 'processing') {
      // Dev fallback: with no host/webhook, mark the row ready so the flow completes.
      await updateVideo(video.id, { status: 'ready' });
    }

    const fresh = await findVideoById(req.params.id);
    res.json(await serializeVideo(fresh, req.user.id));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST toggle a like on a video. Returns the updated KliqVideo. */
app.post('/api/videos/:id/like', authMiddleware, writeLimit, async (req, res) => {
  try {
    const video = await findVideoById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    const videoId = String(video.id);
    const userId = req.user.id;
    const c = await mongo.getCollection('video_likes');
    if (c) {
      const existing = await c.findOne({ video_id: videoId, user_id: userId });
      if (existing) await c.deleteOne({ _id: existing._id });
      else await c.insertOne({ video_id: videoId, user_id: userId, created_at: new Date().toISOString() });
    } else {
      const idx = db.videoLikes.findIndex((l) => l.video_id === videoId && l.user_id === userId);
      if (idx !== -1) db.videoLikes.splice(idx, 1);
      else db.videoLikes.push({ video_id: videoId, user_id: userId, created_at: new Date().toISOString() });
    }
    res.json(await serializeVideo(video, userId));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST record a unique view (per user, or per ip+ua for guests). */
app.post('/api/videos/:id/view', optionalAuthMiddleware, async (req, res) => {
  try {
    const video = await findVideoById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    const videoId = String(video.id);
    const viewerKey = req.userId
      ? `u:${req.userId}`
      : crypto.createHash('sha256').update(`${req.ip}|${req.headers['user-agent'] || ''}`).digest('hex');
    const c = await mongo.getCollection('video_views');
    let counted = false;
    if (c) {
      const existing = await c.findOne({ video_id: videoId, viewer_key: viewerKey });
      if (!existing) {
        await c.insertOne({
          video_id: videoId,
          user_id: req.userId || null,
          viewer_key: viewerKey,
          created_at: new Date().toISOString(),
        });
        counted = true;
      }
    } else {
      const existing = db.videoViews.find((v) => v.video_id === videoId && v.viewer_key === viewerKey);
      if (!existing) {
        db.videoViews.push({ video_id: videoId, user_id: req.userId || null, viewer_key: viewerKey, created_at: new Date().toISOString() });
        counted = true;
      }
    }
    if (counted) await updateVideo(videoId, { views_count: Number(video.views_count || 0) + 1 });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function serializeVideoComment(row) {
  return {
    id: String(row.id),
    videoId: String(row.video_id),
    author: row.author || kliqUserSummary({ id: row.author_id, username: row.author_username }),
    text: row.text,
    createdAt: toIsoString(row.created_at),
    likesCount: Number(row.likes_count || 0),
  };
}

/** GET comments for a video (newest first). */
app.get('/api/videos/:id/comments', optionalAuthMiddleware, async (req, res) => {
  try {
    const videoId = String(req.params.id);
    const c = await mongo.getCollection('video_comments');
    const rows = c
      ? await c.find({ video_id: videoId }).sort({ created_at: -1 }).limit(200).toArray()
      : db.videoComments
          .filter((x) => x.video_id === videoId)
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
          .slice(0, 200);
    res.json(rows.map(serializeVideoComment));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST add a comment to a video. */
app.post('/api/videos/:id/comments', authMiddleware, writeLimit, async (req, res) => {
  try {
    const video = await findVideoById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    const text = String(req.body?.text || '').trim().slice(0, 2000);
    if (!text) return res.status(400).json({ error: 'Comment is empty' });
    const comment = {
      id: crypto.randomUUID(),
      video_id: String(video.id),
      author: kliqUserSummary(req.user),
      author_id: req.user.id,
      author_username: req.user.username || '',
      text,
      likes_count: 0,
      created_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('video_comments');
    if (c) await c.insertOne(comment);
    db.videoComments.push(comment);
    res.status(201).json(serializeVideoComment(comment));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

async function channelSubscriberCount(channelId) {
  const c = await mongo.getCollection('channel_subs');
  if (c) return c.countDocuments({ channel_id: channelId });
  return db.channelSubs.filter((s) => s.channel_id === channelId).length;
}

async function viewerSubscribedToChannel(channelId, viewerId) {
  if (!viewerId) return false;
  const c = await mongo.getCollection('channel_subs');
  if (c) return !!(await c.findOne({ channel_id: channelId, subscriber_id: viewerId }));
  return db.channelSubs.some((s) => s.channel_id === channelId && s.subscriber_id === viewerId);
}

async function countPublicVideos(channelId) {
  const c = await mongo.getCollection('videos');
  if (c) return c.countDocuments({ author_id: channelId, visibility: 'public' });
  return db.videos.filter((v) => String(v.author?.id || v.author_id) === String(channelId) && (v.visibility || 'public') === 'public').length;
}

async function sumChannelViews(channelId) {
  const c = await mongo.getCollection('videos');
  const rows = c
    ? await c.find({ author_id: channelId }).toArray()
    : db.videos.filter((v) => String(v.author?.id || v.author_id) === String(channelId));
  return rows.reduce((s, v) => s + Number(v.views_count || 0), 0);
}

async function channelPayload(username, viewerId) {
  const user = await findUserDocByUsername(username);
  if (!user) return null;
  const summary = kliqUserSummary(user);
  const [subscribersCount, videosCount, totalViews, subscribed] = await Promise.all([
    channelSubscriberCount(user.id),
    countPublicVideos(user.id),
    sumChannelViews(user.id),
    viewerSubscribedToChannel(user.id, viewerId),
  ]);
  return {
    ...summary,
    bio: user.bio || undefined,
    subscribersCount: Number(subscribersCount),
    videosCount: Number(videosCount),
    totalViews: Number(totalViews),
    subscribed,
  };
}

/** GET a channel (KliqChannel) by username. */
app.get('/api/channels/:username', optionalAuthMiddleware, async (req, res) => {
  try {
    const payload = await channelPayload(req.params.username, req.userId || null);
    if (!payload) return res.status(404).json({ error: 'Channel not found' });
    res.json(payload);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST toggle a channel subscription. */
app.post('/api/channels/:username/subscribe', authMiddleware, writeLimit, async (req, res) => {
  try {
    const channel = await findUserDocByUsername(req.params.username);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (String(channel.id) === String(req.user.id))
      return res.status(400).json({ error: "You can't subscribe to yourself" });
    const c = await mongo.getCollection('channel_subs');
    if (c) {
      const existing = await c.findOne({ channel_id: channel.id, subscriber_id: req.user.id });
      if (existing) await c.deleteOne({ _id: existing._id });
      else await c.insertOne({ channel_id: channel.id, subscriber_id: req.user.id, created_at: new Date().toISOString() });
    } else {
      const idx = db.channelSubs.findIndex((s) => s.channel_id === channel.id && s.subscriber_id === req.user.id);
      if (idx !== -1) db.channelSubs.splice(idx, 1);
      else db.channelSubs.push({ channel_id: channel.id, subscriber_id: req.user.id, created_at: new Date().toISOString() });
    }
    res.json(await channelPayload(req.params.username, req.user.id));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ---------------- Dating — /api/dating ---------------- *
 * Collections: dating_profiles, dating_prefs, dating_swipes, dating_matches,
 * dating_messages. No demo/mock user data — the deck is built from real
 * profiles users create via PUT /api/dating/profile.
 */
const DEFAULT_DATING_PREFS = { minAge: 18, maxAge: 80, maxDistanceMiles: 50, showMe: 'everyone' };

async function getDatingProfileDoc(userId) {
  const c = await mongo.getCollection('dating_profiles');
  if (c) return c.findOne({ user_id: userId });
  return db.datingProfiles.find((p) => p.user_id === userId) || null;
}

async function getDatingPrefsDoc(userId) {
  const c = await mongo.getCollection('dating_prefs');
  if (c) return c.findOne({ user_id: userId });
  return db.datingPrefs.find((p) => p.user_id === userId) || null;
}

function serializeDatingPrefs(doc) {
  if (!doc) return { ...DEFAULT_DATING_PREFS };
  return {
    minAge: Number(doc.min_age ?? DEFAULT_DATING_PREFS.minAge),
    maxAge: Number(doc.max_age ?? DEFAULT_DATING_PREFS.maxAge),
    maxDistanceMiles: Number(doc.max_distance_miles ?? DEFAULT_DATING_PREFS.maxDistanceMiles),
    showMe: ['everyone', 'women', 'men'].includes(doc.show_me) ? doc.show_me : 'everyone',
  };
}

async function serializeDatingProfile(profile, myInterests) {
  const user = await findUserDocById(profile.user_id);
  const interests = Array.isArray(profile.interests) ? profile.interests : [];
  let compatibilityPct;
  if (Array.isArray(myInterests) && myInterests.length) {
    const shared = interests.filter((i) => myInterests.includes(i)).length;
    compatibilityPct = Math.round((100 * shared) / myInterests.length);
  }
  const out = {
    user: kliqUserSummary(user) || { id: String(profile.user_id), username: '', displayName: '', verified: false },
    age: Number(profile.age || 0),
    location: profile.location || '',
    bio: profile.bio || '',
    photos: Array.isArray(profile.photos) ? profile.photos : [],
    interests,
    distanceMiles: Number(profile.distance_miles || 0),
    lookingFor: profile.looking_for || 'Long-term',
    verified: !!(user && user.verified),
  };
  if (compatibilityPct != null) out.compatibilityPct = compatibilityPct;
  return out;
}

async function listAllDatingProfiles() {
  const c = await mongo.getCollection('dating_profiles');
  if (c) return c.find({ is_active: { $ne: false } }).toArray();
  return db.datingProfiles.filter((p) => p.is_active !== false);
}

async function listMySwipeTargetIds(userId) {
  const c = await mongo.getCollection('dating_swipes');
  const rows = c ? await c.find({ swiper_id: userId }).toArray() : db.datingSwipes.filter((s) => s.swiper_id === userId);
  return new Set(rows.map((r) => String(r.target_id)));
}

function matchPairKey(a, b) {
  return String(a) < String(b) ? { low: String(a), high: String(b) } : { low: String(b), high: String(a) };
}

async function findMatchByPair(a, b) {
  const { low, high } = matchPairKey(a, b);
  const c = await mongo.getCollection('dating_matches');
  if (c) return c.findOne({ user_low: low, user_high: high });
  return db.datingMatches.find((m) => m.user_low === low && m.user_high === high) || null;
}

/** GET swipe deck (candidates filtered by prefs, excluding swiped/matched). */
app.get('/api/dating/deck', authMiddleware, async (req, res) => {
  try {
    const me = req.user.id;
    const prefs = serializeDatingPrefs(await getDatingPrefsDoc(me));
    const myProfile = await getDatingProfileDoc(me);
    const myInterests = Array.isArray(myProfile?.interests) ? myProfile.interests : [];
    const swiped = await listMySwipeTargetIds(me);
    const all = await listAllDatingProfiles();
    const candidates = [];
    for (const p of all) {
      if (String(p.user_id) === String(me)) continue;
      if (swiped.has(String(p.user_id))) continue;
      if (Number(p.age || 0) < prefs.minAge || Number(p.age || 0) > prefs.maxAge) continue;
      if (await findMatchByPair(me, p.user_id)) continue;
      candidates.push(await serializeDatingProfile(p, myInterests));
    }
    candidates.sort((a, b) => (b.compatibilityPct || 0) - (a.compatibilityPct || 0));
    res.json(candidates.slice(0, 25));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** GET my dating profile, or null if not created yet. */
app.get('/api/dating/profile', authMiddleware, async (req, res) => {
  try {
    const profile = await getDatingProfileDoc(req.user.id);
    if (!profile) return res.json(null);
    res.json(await serializeDatingProfile(profile, null));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** PUT create/update my dating profile (+ optional prefs). */
app.put('/api/dating/profile', authMiddleware, writeLimit, async (req, res) => {
  try {
    const { age, location, bio, interests, lookingFor, prefs } = req.body || {};
    if (!Number.isInteger(age) || age < 18) return res.status(400).json({ error: 'age must be 18+' });
    if (!location || !bio) return res.status(400).json({ error: 'location and bio are required' });

    const profileDoc = {
      user_id: req.user.id,
      age,
      location: String(location).slice(0, 120),
      bio: String(bio).slice(0, 300),
      interests: Array.isArray(interests) ? interests.slice(0, 6) : [],
      photos: Array.isArray(req.body?.photos) ? req.body.photos.slice(0, 6) : [],
      looking_for: String(lookingFor || 'Long-term').slice(0, 40),
      is_active: true,
      distance_miles: 0,
      updated_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('dating_profiles');
    if (c) {
      await c.updateOne(
        { user_id: req.user.id },
        { $set: profileDoc, $setOnInsert: { created_at: new Date().toISOString() } },
        { upsert: true },
      );
    } else {
      const existing = db.datingProfiles.find((p) => p.user_id === req.user.id);
      if (existing) Object.assign(existing, profileDoc);
      else db.datingProfiles.push({ ...profileDoc, created_at: new Date().toISOString() });
    }

    if (prefs) {
      const prefsDoc = {
        user_id: req.user.id,
        min_age: prefs.minAge | 0,
        max_age: prefs.maxAge | 0,
        max_distance_miles: prefs.maxDistanceMiles | 0,
        show_me: ['everyone', 'women', 'men'].includes(prefs.showMe) ? prefs.showMe : 'everyone',
        updated_at: new Date().toISOString(),
      };
      const pc = await mongo.getCollection('dating_prefs');
      if (pc) await pc.updateOne({ user_id: req.user.id }, { $set: prefsDoc }, { upsert: true });
      else {
        const existing = db.datingPrefs.find((p) => p.user_id === req.user.id);
        if (existing) Object.assign(existing, prefsDoc);
        else db.datingPrefs.push(prefsDoc);
      }
    }

    const fresh = await getDatingProfileDoc(req.user.id);
    res.json(await serializeDatingProfile(fresh, null));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** GET my discovery preferences. */
app.get('/api/dating/prefs', authMiddleware, async (req, res) => {
  try {
    res.json(serializeDatingPrefs(await getDatingPrefsDoc(req.user.id)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** PUT update my discovery preferences. */
app.put('/api/dating/prefs', authMiddleware, writeLimit, async (req, res) => {
  try {
    const prefs = req.body || {};
    const prefsDoc = {
      user_id: req.user.id,
      min_age: Number.isInteger(prefs.minAge) ? prefs.minAge : DEFAULT_DATING_PREFS.minAge,
      max_age: Number.isInteger(prefs.maxAge) ? prefs.maxAge : DEFAULT_DATING_PREFS.maxAge,
      max_distance_miles: Number.isInteger(prefs.maxDistanceMiles) ? prefs.maxDistanceMiles : DEFAULT_DATING_PREFS.maxDistanceMiles,
      show_me: ['everyone', 'women', 'men'].includes(prefs.showMe) ? prefs.showMe : 'everyone',
      updated_at: new Date().toISOString(),
    };
    const pc = await mongo.getCollection('dating_prefs');
    if (pc) await pc.updateOne({ user_id: req.user.id }, { $set: prefsDoc }, { upsert: true });
    else {
      const existing = db.datingPrefs.find((p) => p.user_id === req.user.id);
      if (existing) Object.assign(existing, prefsDoc);
      else db.datingPrefs.push(prefsDoc);
    }
    res.json(serializeDatingPrefs(prefsDoc));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST swipe on a candidate. Body: { userId, direction }. Returns match on mutual like. */
app.post('/api/dating/swipe', authMiddleware, writeLimit, async (req, res) => {
  try {
    const { userId, direction } = req.body || {};
    if (!userId || !['like', 'pass'].includes(direction)) {
      return res.status(400).json({ error: 'userId and direction (like|pass) required' });
    }
    const me = req.user.id;
    const targetId = String(userId);
    const swipe = { swiper_id: me, target_id: targetId, direction, created_at: new Date().toISOString() };
    const c = await mongo.getCollection('dating_swipes');
    if (c) await c.updateOne({ swiper_id: me, target_id: targetId }, { $set: swipe }, { upsert: true });
    else {
      const existing = db.datingSwipes.find((s) => s.swiper_id === me && s.target_id === targetId);
      if (existing) Object.assign(existing, swipe);
      else db.datingSwipes.push(swipe);
    }

    if (direction !== 'like') return res.json({ direction });

    // Mutual like → create (or reuse) a match.
    let mutual;
    if (c) mutual = await c.findOne({ swiper_id: targetId, target_id: me, direction: 'like' });
    else mutual = db.datingSwipes.find((s) => s.swiper_id === targetId && s.target_id === me && s.direction === 'like');
    if (!mutual) return res.json({ direction });

    let match = await findMatchByPair(me, targetId);
    if (!match) {
      const { low, high } = matchPairKey(me, targetId);
      match = { id: crypto.randomUUID(), user_low: low, user_high: high, created_at: new Date().toISOString() };
      const mc = await mongo.getCollection('dating_matches');
      if (mc) await mc.insertOne(match);
      db.datingMatches.push(match);
    }
    const other = await findUserDocById(targetId);
    const otherProfile = await getDatingProfileDoc(targetId);
    const photoUrl = Array.isArray(otherProfile?.photos) ? otherProfile.photos[0] : undefined;
    const matchOut = {
      id: String(match.id),
      user: kliqUserSummary(other) || { id: targetId, username: '', displayName: '', verified: false },
      matchedAt: toIsoString(match.created_at),
      unreadCount: 0,
    };
    if (photoUrl) matchOut.photoUrl = photoUrl;
    res.json({ direction, match: matchOut });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

async function listDatingMessages(matchId) {
  const c = await mongo.getCollection('dating_messages');
  if (c) return c.find({ match_id: matchId }).sort({ created_at: 1 }).limit(200).toArray();
  return db.datingMessages
    .filter((m) => m.match_id === matchId)
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
    .slice(0, 200);
}

async function findMatchForUser(matchId, userId) {
  const c = await mongo.getCollection('dating_matches');
  const match = c
    ? await c.findOne({ id: String(matchId) })
    : db.datingMatches.find((m) => String(m.id) === String(matchId));
  if (!match) return null;
  if (String(match.user_low) !== String(userId) && String(match.user_high) !== String(userId)) return null;
  return match;
}

/** GET my matches, newest activity first. */
app.get('/api/dating/matches', authMiddleware, async (req, res) => {
  try {
    const me = req.user.id;
    const c = await mongo.getCollection('dating_matches');
    const matches = c
      ? await c.find({ $or: [{ user_low: String(me) }, { user_high: String(me) }] }).toArray()
      : db.datingMatches.filter((m) => String(m.user_low) === String(me) || String(m.user_high) === String(me));
    const out = [];
    for (const m of matches) {
      const otherId = String(m.user_low) === String(me) ? m.user_high : m.user_low;
      const other = await findUserDocById(otherId);
      const otherProfile = await getDatingProfileDoc(otherId);
      const photoUrl = Array.isArray(otherProfile?.photos) ? otherProfile.photos[0] : undefined;
      const msgs = await listDatingMessages(String(m.id));
      const last = msgs[msgs.length - 1];
      const unreadCount = msgs.filter((x) => String(x.sender_id) !== String(me) && !x.read_at).length;
      const item = {
        id: String(m.id),
        user: kliqUserSummary(other) || { id: String(otherId), username: '', displayName: '', verified: false },
        matchedAt: toIsoString(m.created_at),
        unreadCount,
      };
      if (photoUrl) item.photoUrl = photoUrl;
      if (last) {
        item.lastMessage = last.text;
        item.lastMessageAt = toIsoString(last.created_at);
      }
      out.push(item);
    }
    out.sort((a, b) => String(b.lastMessageAt || b.matchedAt).localeCompare(String(a.lastMessageAt || a.matchedAt)));
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function serializeMatchMessage(row, meId) {
  return {
    id: String(row.id),
    matchId: String(row.match_id),
    author: row.author || { id: String(row.sender_id), username: '', displayName: '', verified: false },
    text: row.text,
    createdAt: toIsoString(row.created_at),
    mine: String(row.sender_id) === String(meId),
  };
}

/** GET messages in a match (marks incoming as read). */
app.get('/api/dating/matches/:id/messages', authMiddleware, async (req, res) => {
  try {
    const match = await findMatchForUser(req.params.id, req.user.id);
    if (!match) return res.status(404).json({ error: 'match not found' });
    const matchId = String(match.id);
    const c = await mongo.getCollection('dating_messages');
    if (c) {
      await c.updateMany(
        { match_id: matchId, sender_id: { $ne: String(req.user.id) }, read_at: { $in: [null, undefined] } },
        { $set: { read_at: new Date().toISOString() } },
      );
    } else {
      for (const m of db.datingMessages)
        if (m.match_id === matchId && String(m.sender_id) !== String(req.user.id) && !m.read_at)
          m.read_at = new Date().toISOString();
    }
    const rows = await listDatingMessages(matchId);
    res.json(rows.map((r) => serializeMatchMessage(r, req.user.id)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST send a message in a match. */
app.post('/api/dating/matches/:id/messages', authMiddleware, writeLimit, async (req, res) => {
  try {
    const match = await findMatchForUser(req.params.id, req.user.id);
    if (!match) return res.status(404).json({ error: 'match not found' });
    const text = String(req.body?.text || '').trim();
    if (!text || text.length > 2000) return res.status(400).json({ error: 'text required (1-2000 chars)' });
    const message = {
      id: crypto.randomUUID(),
      match_id: String(match.id),
      sender_id: req.user.id,
      author: kliqUserSummary(req.user),
      text,
      read_at: null,
      created_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('dating_messages');
    if (c) await c.insertOne(message);
    db.datingMessages.push(message);
    res.status(201).json(serializeMatchMessage(message, req.user.id));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ---------------- Radio — /api/radio ---------------- *
 * Stations are identified by SLUG. Directory starts empty — no demo/mock data.
 * Collections: radio_stations, radio_follows, radio_listeners, radio_tracks.
 */
async function findStationBySlug(slug) {
  const s = String(slug || '').toLowerCase();
  const c = await mongo.getCollection('radio_stations');
  if (c) return c.findOne({ slug: s });
  return db.radioStations.find((x) => String(x.slug).toLowerCase() === s) || null;
}

async function stationLiveListeners(stationId) {
  const cutoff = Date.now() - 60_000;
  const c = await mongo.getCollection('radio_listeners');
  if (c) {
    const rows = await c.find({ station_id: stationId }).toArray();
    return rows.filter((r) => new Date(r.heard_at).getTime() > cutoff).length;
  }
  return db.radioListeners.filter((r) => r.station_id === stationId && new Date(r.heard_at).getTime() > cutoff).length;
}

async function viewerFollowsStation(stationId, viewerId) {
  if (!viewerId) return false;
  const c = await mongo.getCollection('radio_follows');
  if (c) return !!(await c.findOne({ station_id: stationId, user_id: viewerId }));
  return db.radioFollows.some((f) => f.station_id === stationId && f.user_id === viewerId);
}

async function stationCurrentTrack(stationId) {
  const c = await mongo.getCollection('radio_tracks');
  const rows = c
    ? await c.find({ station_id: stationId }).sort({ position: 1 }).limit(1).toArray()
    : db.radioTracks.filter((t) => t.station_id === stationId).sort((a, b) => Number(a.position || 0) - Number(b.position || 0)).slice(0, 1);
  const t = rows[0];
  if (!t) return undefined;
  const track = {
    id: String(t.id),
    title: t.title,
    artist: t.artist,
    durationSeconds: Number(t.duration_seconds || 0),
    audioUrl: t.audio_url,
  };
  if (t.artwork_url) track.artworkUrl = t.artwork_url;
  return track;
}

async function serializeStation(station, viewerId, withTrack) {
  const [liveListeners, following, host] = await Promise.all([
    stationLiveListeners(station.id),
    viewerFollowsStation(station.id, viewerId),
    station.host_user_id ? findUserDocById(station.host_user_id) : Promise.resolve(null),
  ]);
  const out = {
    id: String(station.id),
    slug: station.slug,
    name: station.name,
    description: station.description || '',
    genre: station.genre || 'General',
    coverUrl: station.cover_url || '',
    listeners: Number(liveListeners),
    isLive: !!station.is_live,
    following,
  };
  if (station.stream_url) out.streamUrl = station.stream_url;
  if (host) out.host = kliqUserSummary(host);
  if (withTrack) {
    const track = await stationCurrentTrack(station.id);
    if (track) out.currentTrack = track;
  }
  return out;
}

/** GET station directory. Query: genre. */
app.get('/api/radio/stations', authMiddleware, async (req, res) => {
  try {
    const genre = String(req.query.genre || '').trim();
    const c = await mongo.getCollection('radio_stations');
    let rows = c ? await c.find({}).toArray() : [...db.radioStations];
    if (genre && genre.toLowerCase() !== 'all')
      rows = rows.filter((s) => String(s.genre || '').toLowerCase() === genre.toLowerCase());
    const out = [];
    for (const s of rows) out.push(await serializeStation(s, req.user.id, false));
    out.sort((a, b) => Number(b.isLive) - Number(a.isLive) || b.listeners - a.listeners || a.name.localeCompare(b.name));
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** GET a single station + current track. */
app.get('/api/radio/stations/:slug', authMiddleware, async (req, res) => {
  try {
    const station = await findStationBySlug(req.params.slug);
    if (!station) return res.status(404).json({ error: 'Station not found' });
    res.json(await serializeStation(station, req.user.id, true));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST toggle following a station. */
app.post('/api/radio/stations/:slug/follow', authMiddleware, writeLimit, async (req, res) => {
  try {
    const station = await findStationBySlug(req.params.slug);
    if (!station) return res.status(404).json({ error: 'Station not found' });
    const c = await mongo.getCollection('radio_follows');
    if (c) {
      const existing = await c.findOne({ station_id: station.id, user_id: req.user.id });
      if (existing) await c.deleteOne({ _id: existing._id });
      else await c.insertOne({ station_id: station.id, user_id: req.user.id, created_at: new Date().toISOString() });
    } else {
      const idx = db.radioFollows.findIndex((f) => f.station_id === station.id && f.user_id === req.user.id);
      if (idx !== -1) db.radioFollows.splice(idx, 1);
      else db.radioFollows.push({ station_id: station.id, user_id: req.user.id, created_at: new Date().toISOString() });
    }
    res.json(await serializeStation(station, req.user.id, false));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST listener heartbeat (call ~every 30s while playing). Returns live listener count. */
app.post('/api/radio/stations/:slug/listen', authMiddleware, writeLimit, async (req, res) => {
  try {
    const station = await findStationBySlug(req.params.slug);
    if (!station) return res.status(404).json({ error: 'Station not found' });
    const heard = { station_id: station.id, user_id: req.user.id, heard_at: new Date().toISOString() };
    const c = await mongo.getCollection('radio_listeners');
    if (c) await c.updateOne({ station_id: station.id, user_id: req.user.id }, { $set: heard }, { upsert: true });
    else {
      const existing = db.radioListeners.find((r) => r.station_id === station.id && r.user_id === req.user.id);
      if (existing) existing.heard_at = heard.heard_at;
      else db.radioListeners.push(heard);
    }
    res.json({ listeners: await stationLiveListeners(station.id) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ---------------- Games hub — /api/games ---------------- *
 * Catalog is real product config (seeded on boot). Scores/challenges are real
 * records. Collections: game_catalog, game_scores, game_challenges.
 * NOTE: registered before the chess registerGamesRoutes() router; the chess
 * router owns /api/games/catalog, /api/games/sessions, etc. — no overlap.
 */
function defaultGameCatalog() {
  return [
    { id: 'g1', slug: 'pulse', title: 'Pulse', description: "Tap the beat. Miss three and you're out.", coverUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop', category: 'Rhythm' },
    { id: 'g2', slug: 'neon-runner', title: 'Neon Runner', description: 'Endless runner through the Kliq city grid.', coverUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop', category: 'Arcade' },
    { id: 'g3', slug: 'wordforge', title: 'Wordforge', description: 'Daily word battles against your followers.', coverUrl: 'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&auto=format&fit=crop', category: 'Puzzle' },
    { id: 'g4', slug: 'stack', title: 'Stack', description: 'Precision tower stacking. One pixel off and it falls.', coverUrl: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=800&auto=format&fit=crop', category: 'Arcade' },
    { id: 'g5', slug: 'chess-blitz', title: 'Chess Blitz', description: 'Fast 5-minute chess against the Kliq community.', coverUrl: 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=800&auto=format&fit=crop', category: 'Strategy' },
    { id: 'g6', slug: 'poker-nights', title: 'Poker Nights', description: "Texas Hold'em tables with your crew.", coverUrl: 'https://images.unsplash.com/photo-1541278107931-e006523892df?w=800&auto=format&fit=crop', category: 'Card' },
  ];
}

async function listGameCatalog() {
  const c = await mongo.getCollection('game_catalog');
  if (c) return c.find({}).toArray();
  return db.gameCatalog;
}

async function findGameBySlug(slug) {
  const s = String(slug || '').toLowerCase();
  const c = await mongo.getCollection('game_catalog');
  if (c) return c.findOne({ slug: s });
  return db.gameCatalog.find((g) => String(g.slug).toLowerCase() === s) || null;
}

async function findGameById(id) {
  const c = await mongo.getCollection('game_catalog');
  if (c) return c.findOne({ id: String(id) });
  return db.gameCatalog.find((g) => String(g.id) === String(id)) || null;
}

async function gamePlayersCount(gameId) {
  const c = await mongo.getCollection('game_scores');
  if (c) return c.countDocuments({ game_id: gameId });
  return db.gameScores.filter((s) => s.game_id === gameId).length;
}

async function myBestScore(gameId, userId) {
  const c = await mongo.getCollection('game_scores');
  const row = c
    ? await c.findOne({ game_id: gameId, user_id: userId })
    : db.gameScores.find((s) => s.game_id === gameId && s.user_id === userId);
  return row ? Number(row.best_score) : undefined;
}

async function serializeGame(game, viewerId) {
  const out = {
    id: String(game.id),
    slug: game.slug,
    title: game.title,
    description: game.description || '',
    coverUrl: game.coverUrl || game.cover_url || '',
    category: game.category || 'Arcade',
    playersCount: Number(await gamePlayersCount(game.id)),
  };
  if (viewerId) {
    const best = await myBestScore(game.id, viewerId);
    if (best != null) out.myBestScore = best;
  }
  return out;
}

/** GET the game hub. Query: category. */
app.get('/api/games', authMiddleware, async (req, res) => {
  try {
    const category = String(req.query.category || '').trim();
    let games = await listGameCatalog();
    if (category && category.toLowerCase() !== 'all')
      games = games.filter((g) => String(g.category || '').toLowerCase() === category.toLowerCase());
    const out = [];
    for (const g of games) out.push(await serializeGame(g, req.user.id));
    out.sort((a, b) => b.playersCount - a.playersCount || a.title.localeCompare(b.title));
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** GET a game leaderboard (top scores). */
app.get('/api/games/:slug/leaderboard', authMiddleware, async (req, res) => {
  try {
    const game = await findGameBySlug(req.params.slug);
    if (!game) return res.status(404).json({ error: 'Game not found' });
    const c = await mongo.getCollection('game_scores');
    const rows = c
      ? await c.find({ game_id: game.id }).sort({ best_score: -1 }).limit(50).toArray()
      : db.gameScores.filter((s) => s.game_id === game.id).sort((a, b) => Number(b.best_score) - Number(a.best_score)).slice(0, 50);
    const out = [];
    let rank = 1;
    for (const r of rows) {
      const u = await findUserDocById(r.user_id);
      out.push({
        rank: rank++,
        user: kliqUserSummary(u) || { id: String(r.user_id), username: '', displayName: '', verified: false },
        score: Number(r.best_score),
        me: String(r.user_id) === String(req.user.id),
      });
    }
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST submit a finished run. Keeps the best score. Body: { score }. */
app.post('/api/games/:slug/scores', authMiddleware, writeLimit, async (req, res) => {
  try {
    const score = Number(req.body?.score);
    if (!Number.isFinite(score) || score < 0)
      return res.status(400).json({ error: 'score must be a non-negative number' });
    const game = await findGameBySlug(req.params.slug);
    if (!game) return res.status(404).json({ error: 'Game not found' });
    const floored = Math.floor(score);
    const c = await mongo.getCollection('game_scores');
    let best;
    if (c) {
      const existing = await c.findOne({ game_id: game.id, user_id: req.user.id });
      if (existing) {
        best = Math.max(Number(existing.best_score), floored);
        await c.updateOne({ _id: existing._id }, { $set: { best_score: best, updated_at: new Date().toISOString() }, $inc: { plays: 1 } });
      } else {
        best = floored;
        await c.insertOne({ game_id: game.id, user_id: req.user.id, best_score: floored, plays: 1, updated_at: new Date().toISOString() });
      }
    } else {
      const existing = db.gameScores.find((s) => s.game_id === game.id && s.user_id === req.user.id);
      if (existing) {
        best = Math.max(Number(existing.best_score), floored);
        existing.best_score = best;
        existing.plays = Number(existing.plays || 0) + 1;
      } else {
        best = floored;
        db.gameScores.push({ game_id: game.id, user_id: req.user.id, best_score: floored, plays: 1, updated_at: new Date().toISOString() });
      }
    }
    res.json({ best: Number(best) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

async function serializeChallenge(row) {
  const game = await findGameById(row.game_id);
  const [fromU, toU] = await Promise.all([findUserDocById(row.from_user), findUserDocById(row.to_user)]);
  const out = {
    id: String(row.id),
    game: game ? await serializeGame(game, null) : null,
    from: kliqUserSummary(fromU) || { id: String(row.from_user), username: '', displayName: '', verified: false },
    to: kliqUserSummary(toU) || { id: String(row.to_user), username: '', displayName: '', verified: false },
    status: row.status,
    createdAt: toIsoString(row.created_at),
  };
  if (row.from_score != null) out.fromScore = Number(row.from_score);
  if (row.to_score != null) out.toScore = Number(row.to_score);
  return out;
}

/** GET challenges involving me. */
app.get('/api/games/challenges', authMiddleware, async (req, res) => {
  try {
    const me = req.user.id;
    const c = await mongo.getCollection('game_challenges');
    const rows = c
      ? await c.find({ $or: [{ from_user: me }, { to_user: me }] }).sort({ created_at: -1 }).limit(50).toArray()
      : db.gameChallenges
          .filter((x) => x.from_user === me || x.to_user === me)
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
          .slice(0, 50);
    const out = [];
    for (const r of rows) out.push(await serializeChallenge(r));
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST challenge a friend to a game. Body: { username }. */
app.post('/api/games/:slug/challenges', authMiddleware, writeLimit, async (req, res) => {
  try {
    const username = String(req.body?.username || '').replace(/^@/, '').trim();
    if (!username) return res.status(400).json({ error: 'username is required' });
    const game = await findGameBySlug(req.params.slug);
    if (!game) return res.status(404).json({ error: 'Game not found' });
    const target = await findUserDocByUsername(username);
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (String(target.id) === String(req.user.id))
      return res.status(400).json({ error: 'You cannot challenge yourself' });
    const myBest = await myBestScore(game.id, req.user.id);
    const challenge = {
      id: crypto.randomUUID(),
      game_id: game.id,
      from_user: req.user.id,
      to_user: target.id,
      status: 'pending',
      from_score: myBest != null ? myBest : null,
      to_score: null,
      created_at: new Date().toISOString(),
    };
    const c = await mongo.getCollection('game_challenges');
    if (c) await c.insertOne(challenge);
    db.gameChallenges.push(challenge);
    res.status(201).json(await serializeChallenge(challenge));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/** POST accept/decline an incoming challenge. Body: { accept }. */
app.post('/api/games/challenges/:id/respond', authMiddleware, writeLimit, async (req, res) => {
  try {
    const accept = !!req.body?.accept;
    const status = accept ? 'accepted' : 'declined';
    const id = String(req.params.id);
    const c = await mongo.getCollection('game_challenges');
    let challenge;
    if (c) {
      const existing = await c.findOne({ id });
      if (!existing || String(existing.to_user) !== String(req.user.id) || existing.status !== 'pending')
        return res.status(404).json({ error: 'Challenge not found or already answered' });
      await c.updateOne({ id }, { $set: { status } });
      challenge = { ...existing, status };
    } else {
      const existing = db.gameChallenges.find((x) => String(x.id) === id);
      if (!existing || String(existing.to_user) !== String(req.user.id) || existing.status !== 'pending')
        return res.status(404).json({ error: 'Challenge not found or already answered' });
      existing.status = status;
      challenge = existing;
    }
    res.json(await serializeChallenge(challenge));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * Admin-only smoke test for error tracking: sends a test exception to
 * Sentry/GlitchTip so you can confirm capture in the dashboard. No-op-safe when
 * unconfigured (reports enabled:false). Registered before the /api/:entity wildcard.
 */
app.post('/api/_debug/error-test', authMiddleware, requireAdmin, (req, res) => {
  const captured = sentryCapture(new Error(`GlitchTip smoke test @ ${new Date().toISOString()}`), {
    triggeredBy: req.user?.username || req.userId,
    kind: 'manual-smoke-test',
  });
  res.json({ ok: true, errorTrackingEnabled: sentryEnabled(), captured });
});

registerGamesRoutes(app, authMiddleware);

/**
 * Kliq365 v6 API surface (reels, conversations, notifications, explore, live,
 * listings, analytics, AI moderate/assistant, events, jobs, polls, Q&A, trust,
 * search, achievements, effects, announcements). Registered here so its typed
 * routes win over the generic `/api/:entity` CRUD fallback below.
 */
registerKliqV6Routes(app, {
  mongo,
  db,
  authMiddleware,
  optionalAuthMiddleware,
  writeLimit,
  findUserDocById,
  findUserDocByUsername,
  loadFeedPage,
  buildUserProfile,
  messagesStore,
});

/** Friend requests (send / accept / decline / list) — mutual, approval-based. */
registerFriendRoutes(app, {
  mongo,
  db,
  authMiddleware,
  writeLimit,
  findUserDocById,
  findUserDocByUsername,
  emitToUser,
});

/** Mobile API surface (/api/mobile/*) for the iOS + Android apps. */
registerMobileRoutes(app, {
  mongo,
  db,
  JWT_SECRET,
  findUserDocByEmail,
  findUserDocById,
  findUserDocByUsername,
  validatePasswordStrength,
  loadFeedPage,
  enrichPosts,
  serializePost,
  invalidateFeedCache,
  findPostById,
  getPostEngagement,
  serializeComment,
  emitToUser,
  messagesStore,
  callsAndPush,
  sentryCapture,
});

/**
 * Avatar upload (base64 JSON). Authenticated users only; validates type/size,
 * scopes the object by user id, and stores it on Vercel Blob. Registered before
 * the generic `/api/:entity` wildcard so it isn't shadowed. Degrades to a clean
 * 503 when durable storage isn't configured.
 */
const AVATAR_ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const AVATAR_MAX_SIZE_MB = 5;

app.post('/api/uploads/avatar', authMiddleware, uploadLimit, async (req, res) => {
  try {
    const { base64 } = req.body || {};
    if (!base64 || typeof base64 !== 'string' || !base64.startsWith('data:')) {
      return res.status(400).json({ error: 'Invalid image data' });
    }
    const [meta, data] = base64.split(';base64,');
    if (!meta || !data) {
      return res.status(400).json({ error: 'Malformed base64 image' });
    }
    const contentType = meta.replace('data:', '').trim();
    const ext = AVATAR_ALLOWED_TYPES[contentType];
    if (!ext) {
      return res.status(400).json({ error: 'Only JPEG, PNG, WebP, or GIF images allowed' });
    }
    const buffer = Buffer.from(data, 'base64');
    const sizeMb = buffer.length / (1024 * 1024);
    if (sizeMb > AVATAR_MAX_SIZE_MB) {
      return res.status(413).json({ error: `Image must be under ${AVATAR_MAX_SIZE_MB}MB` });
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN && String(process.env.BLOB_READ_WRITE_TOKEN).trim();
    if (!token) {
      return res.status(503).json({
        error: 'Image uploads are not configured yet. Set BLOB_READ_WRITE_TOKEN on the API host.',
      });
    }
    let put;
    try {
      ({ put } = require('@vercel/blob'));
    } catch {
      return res.status(503).json({ error: 'Upload storage is unavailable.' });
    }

    const userId = req.user?.id || 'anon';
    const key = `avatars/${userId}/${Date.now()}.${ext}`;
    const blob = await put(key, buffer, {
      access: 'public',
      contentType,
      token,
      allowOverwrite: false,
    });
    return res.json({ url: blob.url, pathname: blob.pathname });
  } catch (err) {
    console.error('Avatar upload error:', err?.message || err);
    return res.status(500).json({ error: 'Upload failed. Please try again.' });
  }
});

app.get('/api/:entity', authMiddleware, (req, res) => {
  const { entity } = req.params;
  const key = normalizeEntityKey(entity);
  if (!key || !Array.isArray(db[key])) {
    return res.status(404).json({ message: 'Entity not found' });
  }
  const collection = db[key];
  let filtered = collection;
  Object.keys(req.query).forEach(k => {
    if (req.query[k] !== '' && req.query[k] != null) {
      filtered = filtered.filter(item => item[k] == req.query[k]);
    }
  });
  res.json(filtered);
});

app.post('/api/:entity', authMiddleware, (req, res) => {
  const { entity } = req.params;
  const key = normalizeEntityKey(entity);
  const collection = db[key];
  if (!collection) return res.status(404).json({ message: 'Entity not found' });
  const item = {
    id: Date.now().toString(),
    ...req.body,
    created_at: new Date().toISOString(),
    author_email: req.user.email,
    author_name: req.user.name || req.user.full_name,
  };
  collection.push(item);
  res.json(item);
});

app.get('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const key = normalizeEntityKey(entity);
  if (!key) return res.status(404).json({ message: 'Entity not found' });
  const collection = db[key] || [];
  const item = collection.find(i => i.id === id);
  if (!item) return res.status(404).json({ message: 'Not found' });
  res.json(item);
});

app.put('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const key = normalizeEntityKey(entity);
  const collection = db[key];
  if (!collection) return res.status(404).json({ message: 'Entity not found' });
  const idx = collection.findIndex(i => i.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Not found' });
  collection[idx] = { ...collection[idx], ...req.body };
  res.json(collection[idx]);
});

app.delete('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const key = normalizeEntityKey(entity);
  const collection = db[key];
  if (!collection) return res.status(404).json({ message: 'Entity not found' });
  const idx = collection.findIndex(i => i.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Not found' });
  collection.splice(idx, 1);
  res.json({ success: true });
});

async function respondUploadedFileUrl(req, res) {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  try {
    const optimized = await optimizeImageFile(req.file.path, req.file.mimetype);
    req.file.filename = optimized.filename;
    req.file.path = optimized.filepath;
    req.file.mimetype = optimized.mimetype;
  } catch (err) {
    console.warn('Upload optimize skipped:', err?.message || err);
  }
  try {
    const base = req.protocol + '://' + req.get('host');
    const out = await uploadLocalFileToBlobOrDisk(req.file, { reqBaseUrl: base });
    res.json(out);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || 'Upload failed' });
  }
}

/** Authenticated profile uploads */
app.post('/api/upload', authMiddleware, uploadLimit, uploadImage.single('file'), (req, res, next) => {
  respondUploadedFileUrl(req, res).catch(next);
});

/** Same as /api/upload but no JWT — used during registration before an account exists (rate-limited). */
app.post('/api/upload/register-avatar', authLimit, uploadLimit, uploadImage.single('file'), (req, res, next) => {
  respondUploadedFileUrl(req, res).catch(next);
});

app.use((err, req, res, next) => {
  const msg = err && typeof err.message === 'string' ? err.message : '';
  if (msg.includes('Only JPEG')) {
    return res.status(400).json({ message: msg });
  }
  // Report server errors to Sentry/GlitchTip (no-op when unconfigured).
  if (!err || !err.status || err.status >= 500) {
    sentryCapture(err, { path: req.originalUrl, method: req.method });
  }
  next(err);
});

// Final error reporter (Rollbar when ROLLBAR_ACCESS_TOKEN is set)
installExpressErrorHandler(app);

app.post('/api/functions/invoke', authMiddleware, (req, res) => {
  const { function: fnName, params = {} } = req.body;

  // Restrict sensitive functions to admins only
  if (fnName === 'exportUsers' && req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const fns = {
    getRecommendedContent: () => db.posts.slice(0, params.limit || 10),
    processVideoUpload: () => ({ success: true, videoId: Date.now().toString() }),
    analyzePostContent: () => ({ success: true, analysis: { sentiment: 'positive' } }),
    exportUsers: () => {
      // Admin export of core platform data – exclude passwords
      const users = db.users.map(({ password, ...u }) => u);
      const posts = db.posts;
      const stories = db.stories || [];
      const groups = db.groups;
      const jobs = db.jobs;
      const adCampaigns = db.adCampaigns;
      const chessGames = db.chessGames;
      const chessInvites = db.chessInvites;
      const chessMessages = db.chessMessages;

      return {
        meta: {
          exportedAt: new Date().toISOString(),
          counts: {
            users: users.length,
            posts: posts.length,
            stories: stories.length,
            groups: groups.length,
            jobs: jobs.length,
            adCampaigns: adCampaigns.length,
            chessGames: chessGames.length,
            chessInvites: chessInvites.length,
            chessMessages: chessMessages.length,
          },
        },
        users,
        posts,
        stories,
        groups,
        jobs,
        adCampaigns,
        chessGames,
        chessInvites,
        chessMessages,
      };
    },
  };
  if (fns[fnName]) res.json(fns[fnName](params));
  else res.status(404).json({ message: 'Function not found' });
});

// Seed chess games/invites from seed files (if they exist)
function seedChessDataIfFilesExist() {
  try {
    const gamesPath = path.join(__dirname, 'seedChessGames.json');
    if (fs.existsSync(gamesPath) && db.chessGames.length === 0) {
      const seed = JSON.parse(fs.readFileSync(gamesPath, 'utf8'));
      db.chessGames.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess games from seed data`);
    }
    const invitesPath = path.join(__dirname, 'seedChessInvites.json');
    if (fs.existsSync(invitesPath) && db.chessInvites.length === 0) {
      const seed = JSON.parse(fs.readFileSync(invitesPath, 'utf8'));
      db.chessInvites.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess invites from seed data`);
    }
    const messagesPath = path.join(__dirname, 'seedChessMessages.json');
    if (fs.existsSync(messagesPath) && db.chessMessages.length === 0) {
      const seed = JSON.parse(fs.readFileSync(messagesPath, 'utf8'));
      db.chessMessages.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess messages from seed data`);
    }
    const adCampaignsPath = path.join(__dirname, 'seedAdCampaigns.json');
    if (fs.existsSync(adCampaignsPath) && db.adCampaigns.length === 0) {
      const seed = JSON.parse(fs.readFileSync(adCampaignsPath, 'utf8'));
      db.adCampaigns.push(...seed);
      console.log(`✅ Seeded ${seed.length} ad campaigns from seed data`);
    }
    const jobListingsPath = path.join(__dirname, 'seedJobListings.json');
    if (fs.existsSync(jobListingsPath) && db.jobs.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobListingsPath, 'utf8'));
      db.jobs.push(...seed);
      console.log(`✅ Seeded ${seed.length} job listings from seed data`);
    }
    const jobTemplatesPath = path.join(__dirname, 'seedJobTemplates.json');
    if (fs.existsSync(jobTemplatesPath) && db.jobTemplates.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobTemplatesPath, 'utf8'));
      db.jobTemplates.push(...seed);
      console.log(`✅ Seeded ${seed.length} job templates from seed data`);
    }
    const jobPostingDraftsPath = path.join(__dirname, 'seedJobPostingDrafts.json');
    if (fs.existsSync(jobPostingDraftsPath) && db.jobPostingDrafts.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobPostingDraftsPath, 'utf8'));
      db.jobPostingDrafts.push(...seed);
      console.log(`✅ Seeded ${seed.length} job posting drafts from seed data`);
    }
    const groupsPath = path.join(__dirname, 'seedGroups.json');
    if (fs.existsSync(groupsPath) && db.groups.length === 0) {
      const seed = JSON.parse(fs.readFileSync(groupsPath, 'utf8'));
      db.groups.push(...seed);
      console.log(`✅ Seeded ${seed.length} groups from seed data`);
    }
  } catch (_) {}
}

// Seed users from KLIQ365 community (on startup, if db is empty)
const DEFAULT_SEED_PASSWORD = 'Kliq365!';
async function seedUsersIfEmpty() {
  if (isProduction && process.env.ALLOW_SEED_USERS !== 'true') {
    console.log('ℹ️  Skipping community seed users in production (set ALLOW_SEED_USERS=true to enable).');
    return;
  }
  const usersCol = await mongo.getCollection('users');
  if (usersCol) {
    const count = await usersCol.countDocuments().catch(() => 0);
    if (count > 0) return;
  } else if (prisma) {
    const count = await prisma.user.count().catch(() => 0);
    if (count > 0) return;
  } else if (db.users.length > 0) {
    return;
  }
  try {
    const seedPath = path.join(__dirname, 'seedUsers.json');
    if (!fs.existsSync(seedPath)) return;
    const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
    const hashed = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 10);
    for (const u of seed) {
      const email = u.email || `${u.username}@kliq365.local`;
      const baseUser = {
        id: u.id,
        email,
        password: hashed,
        name: u.displayName || u.name,
        username: u.username,
        full_name: u.displayName || u.name,
        avatar: u.avatar || '',
        role: u.role || 'user',
        verified: !!u.verified,
        created_at: new Date().toISOString(),
      };

      if (usersCol) {
        const exists = await usersCol.findOne({ email });
        if (!exists) await usersCol.insertOne(baseUser);
      } else if (prisma) {
        await prisma.user.upsert({
          where: { email },
          create: {
            email: baseUser.email,
            password: baseUser.password,
            name: baseUser.name,
            username: baseUser.username,
            full_name: baseUser.full_name,
            avatar: baseUser.avatar,
            role: baseUser.role,
            verified: baseUser.verified,
          },
          update: {},
        });
      }

      if (!db.users.some((x) => x.email === email || x.id === u.id)) {
        db.users.push(baseUser);
      }
    }
    const total = usersCol ? await usersCol.countDocuments() : db.users.length;
    console.log(`✅ Seeded ${total} users from KLIQ365 community (default password: ${DEFAULT_SEED_PASSWORD})`);
  } catch (err) {
    console.error('Seed failed:', err.message);
  }
}

/** Seed the Games hub catalog (real product config) when empty. */
async function seedGameCatalogIfEmpty() {
  try {
    const catalog = defaultGameCatalog();
    const col = await mongo.getCollection('game_catalog');
    if (col) {
      const count = await col.countDocuments().catch(() => 0);
      if (count === 0) await col.insertMany(catalog).catch(() => {});
      db.gameCatalog = await col.find({}).toArray();
    } else if (db.gameCatalog.length === 0) {
      db.gameCatalog = catalog;
    }
    console.log(`🎮 Games hub catalog: ${db.gameCatalog.length} games`);
  } catch (err) {
    console.error('Game catalog seed failed:', err.message);
  }
}

(async () => {
  // Bind HTTP first so Railway healthchecks pass while Mongo/Redis/realtime warm up.
  const listenHost = process.env.LISTEN_HOST || '0.0.0.0';
  const httpServer = http.createServer(app);
  await new Promise((resolve, reject) => {
    const server = httpServer.listen(PORT, listenHost, () => {
      console.log(
        `🚀 KLIQ365 backend listening on http://${listenHost}:${PORT} (NODE_ENV=${process.env.NODE_ENV || 'development'})`,
      );
      console.log(`📁 Uploads: ${uploadsDir}`);
      resolve(server);
    });
    server.on('error', async (err) => {
      if (err?.code === 'EADDRINUSE') {
        const existingHealthy = await probeExistingBackend(PORT);
        if (existingHealthy) {
          console.log(`ℹ️ KLIQ365 backend is already running on http://localhost:${PORT}`);
          console.log('ℹ️ Reusing existing backend instance; no new process started.');
          process.exit(0);
        }
        console.error(`❌ Port ${PORT} is already in use by another process.`);
        console.error(`➡️ Stop that process or run with a different port, e.g. PORT=${PORT + 1} npm run backend`);
        process.exit(1);
      }
      reject(err);
    });
  });

  try {
    await initRealtime(httpServer, {
      jwtSecret: JWT_SECRET,
      corsOrigins,
    });
  } catch (err) {
    console.warn('⚠️  Realtime init failed (API still serving):', err.message);
  }

  await mongo.connect();
  await mongo.ensureIndexes();
  try {
    await messagesStore.ensureMessageIndexes();
  } catch (err) {
    console.warn('Message indexes:', err.message);
  }
  try {
    await giftsStore.ensureGiftIndexes();
  } catch (err) {
    console.warn('Gift indexes:', err.message);
  }
  if (isProduction && !process.env.MONGODB_URI) {
    console.error('❌ Production requires MONGODB_URI. Refusing to run on an ephemeral in-memory user store.');
    process.exit(1);
  }
  await connectRedis();
  if (isProduction && !getRedis() && process.env.ALLOW_NO_REDIS !== 'true') {
    console.error(
      '❌ Production requires Redis (REDIS_URL) for shared rate limits, call invites, and email outbox across replicas. Set ALLOW_NO_REDIS=true only for emergency single-instance boots.',
    );
    process.exit(1);
  }
  if (
    isProduction &&
    !(process.env.BLOB_READ_WRITE_TOKEN && String(process.env.BLOB_READ_WRITE_TOKEN).trim()) &&
    process.env.ALLOW_DISK_UPLOADS !== 'true'
  ) {
    console.error(
      '❌ Production requires BLOB_READ_WRITE_TOKEN for durable uploads across replicas. Set ALLOW_DISK_UPLOADS=true only for emergency single-instance boots.',
    );
    process.exit(1);
  }
  const L = createLimiters(getRedis());
  apiLimiter = L.apiLimiter;
  authLimiter = L.authLimiter;
  writeLimiter = L.writeLimiter;
  uploadLimiter = L.uploadLimiter;
  startEmailOutboxWorker();

  await seedUsersIfEmpty();
  await seedCommunitiesIfEmpty();
  await seedGameCatalogIfEmpty();
  if (!isProduction || process.env.ALLOW_SEED_USERS === 'true') {
    seedChessDataIfFilesExist();
  }
  console.log(`👥 Users: ${db.users.length}`);

  // Create Typesense collections up front (best-effort) so search can use them
  // immediately, not only after the first post/user is written.
  void typesenseSearch.ensureCollections();

  // Readiness report: which integrations are live vs. off (feature-gated).
  const integrations = {
    mongo: Boolean(process.env.MONGODB_URI),
    redis: Boolean(getRedis()),
    blob: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    email: emailConfigured(),
    typesense: typesenseSearch.enabled(),
    glitchtip: Boolean(process.env.GLITCHTIP_DSN || process.env.SENTRY_DSN),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    mux: Boolean(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET),
    agora: Boolean(process.env.AGORA_APP_ID && process.env.AGORA_APP_CERTIFICATE),
    openai: Boolean(process.env.OPENAI_API_KEY),
  };
  console.log(
    '[readiness] integrations: ' +
      Object.entries(integrations)
        .map(([k, v]) => `${k}=${v ? 'on' : 'off'}`)
        .join('  '),
  );

  // Graceful shutdown so in-flight requests finish and connections close cleanly
  // on Railway redeploys (prevents dropped requests / connection resets).
  let shuttingDown = false;
  const shutdown = (sig) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n${sig} received — shutting down gracefully…`);
    httpServer.close(async () => {
      try {
        await mongo.getClient()?.close();
      } catch (_) {
        /* ignore */
      }
      process.exit(0);
    });
    // Don't hang forever if a connection is stuck.
    setTimeout(() => process.exit(1), 10000).unref();
  };
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => shutdown(sig));
})().catch((err) => {
  console.error('❌ Backend failed to start:', err);
  process.exit(1);
});

async function probeExistingBackend(port) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}