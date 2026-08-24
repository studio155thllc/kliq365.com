# Kliq365 MVP – Production Checklist

Use this checklist to run Kliq365 MVP in production (frontend on Vercel, backend and DB as you choose).

## 1. Backend (API server)

- **Deploy** `backend/server.js` to a Node host (Railway, Render, Fly.io, or a VPS). The repo’s Vercel project serves the **frontend** (Vite SPA); the Express API is a separate service.
- **Required in production**
  - `NODE_ENV=production`
  - `JWT_SECRET` – set to a strong secret (e.g. `openssl rand -base64 32`). The server **exits on startup** if `NODE_ENV=production` and `JWT_SECRET` is still the default placeholder.
- **Recommended**
  - `MONGODB_URI` (and optional `MONGODB_DB_NAME`) so user data persists. See [MONGODB_ATLAS_SETUP.md](./MONGODB_ATLAS_SETUP.md).
  - `REGISTRATION_OPEN=false` if you want to close signups.
- **Optional**
  - `PORT` (default 3001).

## 2. Frontend (Vercel)

- **Build**
  - Default: `npm run build` (Vite) → `dist/`. Vercel sets `NODE_ENV=production` for the build.
- **Environment variables** (in Vercel project settings)
  - `VITE_APP_URL` – production app URL (e.g. `https://kliq365.com`).
  - `VITE_API_URL` – production API URL (e.g. `https://api.kliq365.com`). The app uses this for auth and API calls.
  - `VITE_REMOTE_API_ENABLED=true` if you rely on the remote API for data.
  - Agora: `VITE_AGORA_APP_ID` (and token backend if you use token-based auth).
  - Supabase (optional): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## 3. Security and DNS

- **HTTPS** – Use HTTPS for both app and API (Vercel and most hosts provide it).
- **CORS** – Production allowlists `FRONTEND_URL`, `https://kliq365.com`, `https://www.kliq365.com`, and any extra origins in `CORS_ORIGINS` (comma-separated). Non-production allows any origin for local dev.
- **www redirect** – `vercel.json` redirects `www.kliq365.com` → `kliq365.com`. Point your domain’s DNS to Vercel and ensure the hostnames match.

## 4. Quick reference

| Item              | Development              | Production (MVP)                    |
|-------------------|--------------------------|-------------------------------------|
| Frontend          | `npm run dev` (Vite)     | Vercel (build → `dist`)             |
| Backend           | `npm run backend`        | Separate host, `NODE_ENV=production`|
| JWT_SECRET        | Default OK               | **Must** set strong secret          |
| User storage      | In-memory or MongoDB     | **Recommend** MongoDB Atlas         |
| VITE_APP_URL      | `http://localhost:3000`  | `https://kliq365.com`               |
| VITE_API_URL      | Omit or local API        | `https://api.kliq365.com` (or your API URL) |

After setting env vars and deploying both frontend and backend, run a full flow: register, login, and a couple of authenticated actions to confirm production behavior.
