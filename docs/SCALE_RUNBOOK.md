# Scale-up runbook — get KLIQ365 ready for high volume

Code in this repo now supports multi-instance API scaling. **You still must wire accounts/keys in dashboards.**

## Already implemented in code

| Area | What shipped |
|------|----------------|
| Redis call signaling + push tokens | `backend/lib/callsAndPush.js` — shared across replicas when `REDIS_URL` is set |
| Blob uploads from Express | Prefers `BLOB_READ_WRITE_TOKEN` → Vercel Blob CDN; falls back to disk |
| Email password reset | Resend via `RESEND_API_KEY` (`backend/lib/email.js`) |
| Write/upload rate limits | Redis-backed when Redis is up |
| Mongo indexes | Includes `password_resets` + TTL |
| CORS allowlist | `FRONTEND_URL` + `kliq365.com` + `CORS_ORIGINS` |
| Agora token | Auth required in production (set `AGORA_TOKEN_PUBLIC=true` only for emergencies) |
| Optional Sentry | `SENTRY_DSN` (+ install `@sentry/node` on the API image) |
| Node pool default | `MONGODB_MAX_POOL_SIZE` default **25** |

## Dashboard checklist (you)

### 1) Data plane (do this first)

1. **MongoDB Atlas** (M10+ when traffic grows; M0 OK early)
   - Create cluster in same region as Railway
   - Network Access: allow Railway egress (or `0.0.0.0/0` temporarily)
   - Copy URI → Railway `MONGODB_URI`, `MONGODB_DB_NAME=kliq365`
2. **Managed Redis** (Upstash / Redis Cloud) **or** keep Railway Redis plugin
   - Set Railway `REDIS_URL`
3. Confirm: `GET https://kliq365.com/api/health?deep=1` → `mongo_ok` + `redis_ok`

### 2) Media

1. Vercel → Storage → **Blob** → create store
2. Copy `BLOB_READ_WRITE_TOKEN` to **both** Vercel (Production) and Railway
3. Profile uploads then hit CDN URLs (not ephemeral Railway disk)

### 3) Email

1. Create a [Resend](https://resend.com) account, **verify domain** at https://resend.com/domains (required — unverified `EMAIL_FROM` domains return 403 and no email is delivered)
2. Railway: `RESEND_API_KEY`, `EMAIL_FROM=KLIQ365 <noreply@yourdomain.com>` (domain must match the verified domain)
3. Until verified, forgot-password returns `resetUrl` when send fails so users can reset in-app; after verification, links arrive by email
3. Test `/forgot-password`

### 4) API horizontal scale

1. Railway → `kliq365.com` service → **Scaling** → raise replicas (2+)
2. Only after Redis + Blob + Mongo Atlas are wired
3. Keep one stable `JWT_SECRET`

### 5) Vercel plan

1. Upgrade **kliq365inc** off Hobby when bandwidth / function limits bite
2. Keep Hobby-safe single proxy (`api/k365-proxy.js`) until then

### 6) Observability (optional)

1. Create Sentry project → set `SENTRY_DSN` on Railway
2. Add `@sentry/node` to `backend/package.railway.json` and redeploy
3. Watch `/api/metrics` + Railway logs + deep health

### 7) Live / push

1. Agora: `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE` on Railway + `VITE_AGORA_APP_ID` on Vercel build
2. FCM: `FCM_SERVER_KEY` for incoming-call pushes

## Verify

```bash
curl -s "https://kliq365.com/api/health?deep=1"
curl -s "https://kliq365.com/api/version"
curl -s "https://kliq365.com/api/metrics"
```

Deep health must stay green before you bump replicas.
