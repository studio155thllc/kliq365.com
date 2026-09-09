# Kliq365 — Events, Jobs, Polls/Q&A, Trust, Badges, Search, News

Standalone Express + Postgres modules for your Railway server. No third-party
platform dependency.

## 1. Database

```bash
psql "$DATABASE_URL" -f server/sql/community-suite.sql
```

Assumes an existing `users(id uuid, username, display_name, avatar_url, verified)`
table. Search also reads your existing `posts`, `post_likes`, `post_comments`,
`videos`, `communities`, `community_members`, and `followers` tables — adjust the
column names in `server/routes/search.js` / `trust.js` if yours differ.

## 2. Mount the routes

```js
const pool = require('./db'); // your pg Pool

app.use('/api/events',        require('./routes/events')(pool));
app.use('/api/jobs',          require('./routes/jobs')(pool));
app.use('/api',               require('./routes/polls')(pool));        // /api/polls + /api/questions
app.use('/api/trust',         require('./routes/trust')(pool));
app.use('/api/achievements',  require('./routes/achievements')(pool));
app.use('/api/announcements', require('./routes/announcements')(pool));
app.use('/api/search',        require('./routes/search')(pool));
```

All routes require `server/middleware/auth.js` (JWT → `req.user = { id, username }`).

## 3. Frontend

Set `VITE_KLIQ_API_URL=https://your-railway-app.up.railway.app` and the screens
switch from local demo data to these endpoints automatically.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/events?category=` | Event list |
| GET | `/api/events/:slug` | Event detail |
| POST | `/api/events/:slug/rsvp` | Toggle RSVP |
| POST | `/api/events/:slug/tickets` | Claim free ticket (paid → 402) |
| GET | `/api/events/tickets/mine` | My tickets |
| GET/POST | `/api/jobs` | List / post a role |
| POST | `/api/jobs/:slug/apply` | Apply |
| GET/POST | `/api/polls` | List / create poll |
| POST | `/api/polls/:id/vote` | Vote |
| GET/POST | `/api/questions` | List / ask |
| POST | `/api/questions/:id/upvote` | Toggle upvote |
| GET | `/api/trust` | Trust score + checklist |
| POST | `/api/trust/verify` | Request verification |
| GET | `/api/achievements` | Level, XP, streak, badges |
| POST | `/api/achievements/:id/claim` | Claim badge (+250 XP) |
| GET | `/api/announcements?category=` | News list |
| POST | `/api/announcements/:id/read` | Mark read |
| GET | `/api/search?q=&type=&sort=&time=` | Cross-entity search |

## Still needed before launch

- **Paid tickets**: `/api/events/:slug/tickets` returns `402 requiresPayment`
  for priced types. Insert the ticket only after your payment provider
  (e.g. Stripe Checkout) confirms the charge.
- **ID verification**: `/api/trust/verify` queues a request; approving it needs
  a KYC provider and admin review that updates `user_trust.level`.
- **Badge progress**: increment `user_badges.progress` from your existing post,
  live, follower, and earnings code paths (example in `routes/achievements.js`).
- **Search at scale**: swap ILIKE for `tsvector` + GIN indexes (snippet in
  `routes/search.js`).
- **Camera effects** run entirely in the browser; no server needed.
