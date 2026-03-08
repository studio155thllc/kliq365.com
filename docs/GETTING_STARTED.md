# Kliq365 MVP – Full setup guide

One place for **local dev**, **env/config**, **deploy**, **MongoDB**, and **troubleshooting**. Follow in order or jump to a section.

---

## 1. What you have

| Part | What it is | Where it runs |
|------|------------|----------------|
| **Frontend** | Vite + React SPA | Local: `npm run dev`. Production: **Vercel** (builds to `dist/`). |
| **Backend** | Express API (`backend/server.js`) | Local: `npm run backend`. Production: **Separate host** (Railway, Render, etc.). |
| **Database** | Users (and optional data) | In-memory (dev) or **MongoDB Atlas** (recommended for production). |

The frontend calls the backend via `VITE_API_URL`. On Vercel you deploy only the frontend; the API must be deployed elsewhere and its URL set in Vercel env.

---

## 2. Local development (quick start)

```bash
# From project root
npm install
cp .env.example .env.local          # optional: edit for local
cp backend/.env.example backend/.env
npm run dev                         # frontend → http://localhost:3000
npm run backend                     # backend  → http://localhost:3001 (separate terminal)
```

- App: http://localhost:3000  
- API: http://localhost:3001  
- Without `VITE_API_URL`, the app uses `window.location.origin + '/api'`; with a separate backend, set `VITE_API_URL=http://localhost:3001` in `.env.local` so the app talks to your local API.

---

## 3. Environment variables (all of them)

### Frontend (Vite) – set in `.env.local` (local) or **Vercel** (production)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_APP_URL` | No | App URL (e.g. `https://kliq365.com` in prod). |
| `VITE_API_URL` | No* | API base URL. Defaults to same origin `/api`. Set to your backend URL (e.g. `https://api.kliq365.com`) in production. |
| `VITE_REMOTE_API_ENABLED` | No | Set to `true` if you want the app to use the remote API for data. |
| `VITE_AGORA_APP_ID` | For video | Agora app ID for video calls / streaming. |
| `VITE_SUPABASE_URL` | No | Supabase URL if you use it. |
| `VITE_SUPABASE_ANON_KEY` | No | Supabase anon key if you use it. |

\* Required in production if the backend is on another host.

### Backend – set in `backend/.env` (local) or your **backend host** (production)

| Variable | Required (prod) | Description |
|----------|------------------|-------------|
| `NODE_ENV` | Yes | Set to `production` on the server. |
| `JWT_SECRET` | Yes | Strong secret (e.g. `openssl rand -base64 32`). Server **exits** in production if this is still the default. |
| `PORT` | No | Default 3001. Host often sets this. |
| `MONGODB_URI` | Recommended | Atlas connection string. See [MONGODB_ATLAS_SETUP.md](./MONGODB_ATLAS_SETUP.md). |
| `MONGODB_DB_NAME` | No | Database name (default `kliq365`). |
| `REGISTRATION_OPEN` | No | Set to `false` to disable new signups. |

---

## 4. MongoDB Atlas (persistent users)

1. Sign up at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas), create a project and an **M0 free** cluster.  
2. **Database Access** → add a user (password auth).  
3. **Network Access** → add your IP (or allow from anywhere for testing).  
4. **Connect** → Drivers → copy Node.js connection string.  
5. Set in backend env:
   ```env
   MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster....mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB_NAME=kliq365
   ```
6. Restart backend; you should see `✅ MongoDB Atlas connected`.

Full steps and troubleshooting: [MONGODB_ATLAS_SETUP.md](./MONGODB_ATLAS_SETUP.md).

---

## 5. Deploy frontend (Vercel)

1. Push your repo to GitHub and import the project in [vercel.com](https://vercel.com).  
2. Vercel uses `vercel.json`: build `npm run build`, output `dist/`. No changes needed.  
3. In Vercel → **Project → Settings → Environment Variables**, add at least:
   - `VITE_APP_URL` = your production app URL (e.g. `https://kliq365.com`)
   - `VITE_API_URL` = your production API URL (e.g. `https://api.kliq365.com`)
4. Redeploy. Your domain (or `.vercel.app`) will serve the SPA.

---

## 6. Deploy backend (Railway / Render / other)

The backend is a **Node app** (Express). Deploy `backend/server.js` and set env on the host.

**Railway**

1. New Project → Deploy from GitHub (or upload).  
2. Root directory: set to the repo root; start command: `node backend/server.js` (or `npm run backend`).  
3. Add variables: `NODE_ENV=production`, `JWT_SECRET=<strong-secret>`, and optionally `MONGODB_URI`, `MONGODB_DB_NAME`, `REGISTRATION_OPEN`.  
4. Deploy; note the public URL (e.g. `https://your-app.up.railway.app`) and use it as `VITE_API_URL` in Vercel.

**Render**

1. New → Web Service → connect repo.  
2. Build: leave empty or `npm install`. Start: `node backend/server.js`.  
3. Add env vars (same as above).  
4. Deploy and set the service URL as `VITE_API_URL` in Vercel.

**VPS (e.g. Ubuntu)**

- Install Node 20, clone repo, `npm install`, then run with PM2 or systemd: `node backend/server.js`. Set `NODE_ENV`, `JWT_SECRET`, `MONGODB_URI`, etc. in env or `.env` in the backend directory.

---

## 7. Common errors and fixes

| Problem | What to do |
|--------|------------|
| **Backend exits: "Production requires a strong JWT_SECRET"** | Set `JWT_SECRET` to a long random string (e.g. `openssl rand -base64 32`) and `NODE_ENV=production` on the backend host. |
| **Login/register fails in production** | Ensure `VITE_API_URL` in Vercel points to the **exact** backend URL (no trailing slash). Check backend CORS and that the backend is reachable from the browser. |
| **"MongoDB Atlas connected" never appears** | Set `MONGODB_URI` in the **same** env the backend reads; restart backend. For Atlas: check Network Access (IP allowlist) and credentials. |
| **Vercel build fails** | Ensure `npm run build` works locally (`npm ci && npm run build`). Check Node version (e.g. 20 in `package.json` engines). |
| **Blank page after deploy** | Confirm `outputDirectory` in `vercel.json` is `dist` and the build finishes. Check browser console for 404s or wrong `VITE_APP_URL` / `VITE_API_URL`. |
| **CORS errors** | Backend uses `cors({ origin: true })`. If you restrict origins, add your frontend origin (e.g. `https://kliq365.com`). |

---

## 8. Post-launch checklist

- [ ] Backend runs with `NODE_ENV=production` and a **custom** `JWT_SECRET`.  
- [ ] MongoDB Atlas connected (or accept in-memory for a minimal test).  
- [ ] Frontend on Vercel has `VITE_APP_URL` and `VITE_API_URL` set.  
- [ ] Test: open app → Register → Login → do one authenticated action (e.g. create post or view profile).  
- [ ] (Optional) Set `REGISTRATION_OPEN=false` when you want to close signups.  

---

## 9. Doc index

| Doc | Purpose |
|-----|--------|
| **This file** | Full setup: dev, env, deploy, MongoDB, errors. |
| [MVP_PRODUCTION.md](./MVP_PRODUCTION.md) | Short production checklist and quick reference. |
| [MONGODB_ATLAS_SETUP.md](./MONGODB_ATLAS_SETUP.md) | Step-by-step MongoDB Atlas setup. |

If you hit an error not listed above, check the backend logs and the browser Network tab (API URL and response). For "all" in one place, this guide plus the two linked docs cover it.
