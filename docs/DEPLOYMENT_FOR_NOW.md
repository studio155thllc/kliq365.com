# Deployment “for now” (MVP)

This matches how the repo is built today: **no extra scale layer** (no Redis cluster, no multi-region app tier). That is intentional until traffic requires it.

## What to run

| Piece | Role |
|--------|------|
| **MongoDB Atlas** | Source of truth for users, posts, etc. Set `MONGODB_URI` on the backend. |
| **Express** (`npm run backend` / `backend/server.js`) | Real API: auth, `/api/posts`, `/api/users`, uploads. |
| **Vite static build** (`dist/`) | SPA; can live on **Vercel**, Netlify, or any static host. |

## Typical “for now” layout

1. **Atlas**: M0 cluster, Network Access for your API server’s egress (or `0.0.0.0/0` while testing).
2. **API**: Run Node on **Railway**, **Render**, **Fly.io**, a small **VPS**, or similar. Set `MONGODB_URI`, `JWT_SECRET` (strong), `NODE_ENV=production`, `PORT` as required by the host.
3. **Frontend**: Deploy `dist/` to Vercel. Point the client at your API:
   - Either put the API **behind the same domain** (reverse proxy / rewrites), **or**
   - Set **`VITE_API_URL`** in Vercel to your API base (e.g. `https://api.yourdomain.com/api`) and configure **CORS** on Express for your site origin.

## What not to rely on “for now”

- Vercel **`/api/*.js`** handlers in this repo are **stubs** for some routes (e.g. posts empty list) unless you replace them. Prefer the **Express + Mongo** stack for full behavior.
- **In-memory** fallback in the server is for dev only; production should always use **MongoDB**.

## Quick checklist

- [ ] `backend/.env` (or host env) has `MONGODB_URI` and `JWT_SECRET`
- [ ] `npm run test:mongo` passes from a machine that uses the same URI as production (or CI)
- [ ] Frontend env: `VITE_REMOTE_API_ENABLED` not `false` (production build already enables sync when appropriate)
- [ ] CORS allows your production site origin if API is on another subdomain

When you outgrow this, add caching, rate limits, horizontal app instances, and observability. See **`docs/PRODUCTION_GLOBAL_SCALE.md`** for a global production checklist.
