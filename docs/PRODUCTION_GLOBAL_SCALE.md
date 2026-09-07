# Kliq365 — live at global scale

This is the operational map: **edge CDN for the SPA**, **MongoDB Atlas** for data, **Vercel Blob** for uploads, and a **hosted Node API** for auth and business logic. Scale each layer when traffic grows.

## Architecture (what runs where)

| Layer | Service | Role |
|--------|---------|------|
| **Frontend** | Vercel (or any static host) | `npm run build` → `dist/` served worldwide on the Vercel Edge Network. |
| **API** | Node `backend/server.js` on Railway, Render, Fly.io, etc. | Auth, users, posts, follows, `/api/upload` to disk **or** rely on Vercel serverless `api/upload.js` + Blob on Vercel. |
| **Database** | MongoDB Atlas | `MONGODB_URI` + `MONGODB_DB_NAME` (e.g. `kliq365`). Use a paid tier and backups for production. |
| **Images** | Vercel Blob | `BLOB_READ_WRITE_TOKEN` on Vercel; profile/cover URLs stored as strings in MongoDB. |

Static assets are already **CDN-cached globally** on Vercel. Your **API region** is whatever region you pick on the host (or Vercel function region); put Atlas in the **same cloud region** when possible to cut latency.

## Must-have before “world” traffic

1. **Strong secrets**
   - `JWT_SECRET` — long random string; **never** the default in `server.js`.
   - Atlas DB user password — strong; rotate if ever leaked.

2. **MongoDB Atlas**
   - **Network Access**: allow your API host egress IPs, or temporarily `0.0.0.0/0` only if you accept the risk (better: fixed egress IPs from your host).
   - **Cluster**: start with M10+ for production SLAs when revenue/users justify it; M0 is fine for early launch.
   - **Indexes**: `backend/db/mongo.js` `ensureIndexes()` — keep migrations in sync as you add queries.

3. **API host (Express)**
   - Set `NODE_ENV=production`, `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET`, `PORT` as required.
   - `trust proxy` is enabled in production (see `backend/server.js`) so `req.ip` / HTTPS behind load balancers stay correct. Override with `TRUST_PROXY_HOPS` if your provider uses multiple hops.

4. **Frontend → API**
   - Same domain: reverse-proxy `/api` to Express (advanced).
   - **Or** set **`VITE_API_URL`** at build time to `https://api.yourdomain.com/api` (see `.env.production` comments).
   - CORS: Express uses `cors({ origin: true })` — ensure production origins are what you expect (tighten to your domain list if needed).

5. **Vercel project env**
   - `BLOB_READ_WRITE_TOKEN` for Blob uploads (`api/upload.js`).
   - Optional: same `MONGODB_URI` only if a serverless route needs DB (most full features use Express + Mongo).

6. **Health checks**
   - `GET /api/health` — load balancers; pings Mongo/Redis when configured (`?deep=1` for detail). Returns **503** if a configured dependency is down.
   - `GET /api/metrics` — per-instance counters (feed cache hits/misses, posts created, memory).
   - `npm run test:mongo` and `npm run test:integrations` in CI before deploy.

## Redis + rate limits (built into `backend/server.js`)

Optional **`REDIS_URL`** (Upstash, ElastiCache, Redis Cloud, local Docker):

- **Distributed rate limits** across multiple Node instances (`express-rate-limit` + `rate-limit-redis`). Without Redis, limits stay **in-memory** (fine for a single instance).
- **Feed page cache** for **`GET /api/posts`** (default **15s** when Redis is up; override with **`API_FEED_CACHE_TTL_SEC`**). Invalidated on post create via generation bump.
- **Users directory cache** for **`GET /api/users`** (default **20s** when Redis is up; override with **`API_USERS_CACHE_TTL_SEC`**). Invalidated on register and profile update.
- Tune with **`RATE_LIMIT_API_MAX`** and **`RATE_LIMIT_AUTH_MAX`** (per 15-minute window).

## Multi-region app tier (operations, not a code switch)

Run the **same** `backend/server.js` in more than one region on your host (Fly Machines, k8s, etc.), each with the same **`MONGODB_URI`**. Set **`REGION`** (or rely on **`FLY_REGION`** / **`VERCEL_REGION`** / **`AWS_REGION`**) so **`GET /api/health`** reports which instance answered—useful for debugging. Start with **one** API region + **global CDN** for the SPA; add regions when latency or HA requires it.

## Growth path (when you need more)

- **Horizontal API**: run multiple Node instances behind a load balancer; Atlas handles concurrent connections; raise `MONGODB_MAX_POOL_SIZE` carefully. Use **Redis** so rate limits, feed cache, **and call invites** stay consistent across instances.
- **Uploads**: set `BLOB_READ_WRITE_TOKEN` on Railway so Express uploads go to Vercel Blob (not ephemeral disk).
- **Email**: set `RESEND_API_KEY` for password-reset mail (`backend/lib/email.js`).
- **Indexes**: `ensureIndexes()` creates posts/users/follows/`password_resets` indexes on boot.
- **Observability**: `GET /api/metrics` + optional `SENTRY_DSN` + Railway logs.
- **Ops checklist**: see `docs/SCALE_RUNBOOK.md`.

## Quick commands

```bash
npm run build
npm run test:mongo
npm run test:integrations
```

See also `docs/DEPLOYMENT_FOR_NOW.md` for the minimal split (static + API + Atlas).
