# Merging into the Kliq365 that's already running

Goal: add the new capabilities **without changing what Kliq365 does today**.
Nothing below edits an existing file except three small, reversible lines in
your server entry file and (optionally) one route in the web app.

## 1. Copy the folders in — no overwrites

Copy these into your repo. They are all new paths; nothing existing is replaced:

```
server/platform/      server/services/      server/kliq/mount.js
server/routes/        server/sql/           server/lib/
server/scripts/migrate.js
src/kliq365/          native/
```

If you already have a `server/routes/` folder, copy only the route files you
don't already have. Do **not** copy `server/index.js` — that file is the
standalone/alternative entry point and would replace yours.

## 2. Add the new tables

The SQL files only ever `CREATE TABLE IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`,
so they can't damage existing data.

```bash
cd server && npm install && npm run migrate
```

## 3. Attach the services to your running app (3 lines)

In your current server entry file, after your own routes and before your 404
handler:

```js
const { mountKliq } = require('./kliq/mount');
const stopKliq = mountKliq(app, { pool });   // pool = your existing pg Pool
process.on('SIGTERM', stopKliq);
```

That adds only these prefixes:

| Prefix | What it serves |
| --- | --- |
| `/api/graph/*` | follow / unfollow / followers / counts |
| `/api/feed/*` | ranked timeline + engagement signals |
| `/api/notifications/*` | list + unread count |
| `/api/realtime/*` | live updates over one connection per user |
| `/api/moderation/*` | reports + review queue |
| `/api/media/*` | direct video upload tickets |

Everything Kliq365 already answers stays exactly as it is.

### Options

```js
mountKliq(app, {
  pool,
  services: ['graph', 'feed', 'notifications'], // pick only what you want
  prefix: '/api/v2',                            // park it all under a new namespace
  webhooks: true,                               // Stripe/Mux webhooks (must be BEFORE express.json)
  observability: true,                          // /healthz /readyz /metrics
  dispatcher: true,                             // background event worker (default on)
});
```

Add the extra feature APIs (events, jobs, polls, dating, radio, games,
monetization, KliqTube, search, trust, badges) only when you want them:

```js
mountKliq(app, { pool, services: [...DEFAULT_SERVICES, 'legacy'] });
```

If a prefix collides with something you already serve, drop that name from
`services` or set `prefix`. Mounting after your own routes means yours win.

### Backing it out

Delete the three lines. The new tables stay but nothing reads them, and the
old behaviour is back on the next restart.

## 4. Environment variables (all optional except the database)

```
DATABASE_URL=            # you already have this
JWT_SECRET=              # you already have this — the new routes use the same tokens
KLIQ_INTERNAL_TOKEN=     # only if you split services onto separate machines later
REDIS_URL=               # optional cache tier; works fine without it
STRIPE_SECRET_KEY=       # only for paid tickets / identity checks
MUX_TOKEN_ID= MUX_TOKEN_SECRET=   # only for video uploads
KLIQ_FANOUT_LIMIT=5000   # follower count above which the feed switches to read-merge
```

Missing keys never crash the server; the matching endpoint just replies
"not configured".

## 5. Web app side — a separate area, not a rewrite

`src/kliq365/` is self-contained. Give it its own route in your existing app,
e.g.:

```tsx
// wherever your routes are defined
<Route path="/next/*" element={<KliqApp />} />
```

and set `VITE_KLIQ_API_URL` to your Railway API URL. Your current screens are
untouched; the new experience lives beside them until you decide to promote it.

## 6. Phone apps

`native/ios` and `native/android` are standalone projects that talk to the same
API. They don't touch the web build at all.

## Sanity check after merging

```bash
curl -s $API/api/health          # your existing check, still works
curl -s $API/healthz             # new, if observability: true
curl -s $API/api/feed/home -H "Authorization: Bearer $TOKEN"
```
