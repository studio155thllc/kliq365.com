# Production API scale gate

**Gate:** `GET https://kliq365.com/api/health?deep=1` must show `mongo_ok: true` and `redis_ok: true`.

## Current status (passed)

**Gate:** `GET https://kliq365.com/api/health?deep=1` → `mongo_ok: true`, `redis_ok: true`, HTTP 200.

**Wiring notes:**
- Production domain `kliq365.com` is Vercel project **`kliq365inc`** (set `KLIQ365_BACKEND_URL` there).
- Railway public domain must target the container **PORT** (currently **8080**). A stale target of 3000 caused public 502s while internal healthchecks passed.
- API image is Dockerfile-based (`backend/package.railway.json` deps only).
- Production Mongo/Redis currently run as Railway plugins (`MongoDB`, `Redis`). The old Atlas hostname in `backend/.env` no longer resolves (`ENOTFOUND`); restore Atlas later if you want shared cloud Mongo.

## Fix (you must do in dashboards)

### 1) Redeploy Express on Railway

1. Open [Railway](https://railway.app) → project that should run KLIQ365 API.
2. Ensure start command is `node backend/server.js` (see `railway.toml`).
3. Set variables (Production):

```env
NODE_ENV=production
JWT_SECRET=<long random>
MONGODB_URI=mongodb+srv://...
MONGODB_DB_NAME=kliq365
REDIS_URL=redis://...   # or rediss:// Upstash
FRONTEND_URL=https://kliq365.com
```

4. Deploy and copy the **public HTTPS origin** (no path), e.g. `https://something.up.railway.app`.
5. Confirm directly:

```bash
curl -s "https://YOUR-RAILWAY-HOST/api/health?deep=1"
```

Expect `mongo_ok: true`, `redis_ok: true` (and `ok: true` unless you use `?strict=1` while degraded).

### 2) Point Vercel at that origin

1. Vercel → Project → Settings → Environment Variables  
2. Set **`KLIQ365_BACKEND_URL`** = `https://YOUR-RAILWAY-HOST` (no `/api`, no trailing slash)  
3. Enable for **Production**  
4. **Redeploy** the latest commit (env changes are not applied to old deployments)

### 3) Verify the gate on kliq365.com

```bash
curl -s "https://kliq365.com/api/backend-status"
curl -s "https://kliq365.com/api/health?deep=1"
```

Pass criteria:

- `backend-status.ok === true`
- `health.mongo_ok === true`
- `health.redis_ok === true`

## Code helpers (Hobby-safe: one proxy function)

| Route | Purpose |
|-------|---------|
| `/api/health` | Rewrite → `k365-proxy?path=health` |
| `/api/metrics` | Rewrite → Express metrics |
| `/api/backend-status` | Local diagnostic of Vercel→Railway wiring |
| `/api/k365-proxy?path=...` | Single Express proxy (keeps ≤12 Vercel functions) |

**Note:** Vercel Hobby allows max **12** Serverless Functions. Extra dedicated `api/*.js` files will fail deploy.
