# Kliq365 API — wiring guide

Plain Node + Express + Postgres. No third-party platform lock-in: copy this
`server/` folder into your GitHub repo and deploy it on Railway.

## 1. Install

```bash
cd server
npm install
cp .env.example .env    # fill in the values
```

## 2. Database

Point `DATABASE_URL` at your Railway Postgres, then:

```bash
npm run migrate
```

That applies every file in `server/sql` in the right order and records what it
ran in `kliq_migrations`, so it is safe to re-run after each deploy:

| File | What it creates |
| --- | --- |
| `monetization.sql` | tiers, subscriptions, tips, payouts |
| `kliqtube.sql` | videos, channels, comments, views |
| `dating.sql` | profiles, preferences, swipes, matches, messages |
| `radio.sql` | stations, follows, listener sessions |
| `games.sql` | games, scores, challenges |
| `community-suite.sql` | events/tickets, jobs, polls & Q&A, trust, badges, announcements |
| `community-suite-launch.sql` | Stripe payment refs, ID-check refs, search indexes |
| `badges-seed.sql` | the badge rows the progress hooks reference |

## 3. Run

```bash
npm start           # node index.js
```

Railway: start command `npm start`, health check path `/api/health`.

## 4. What `index.js` mounts

Order is deliberate — Stripe webhooks need the raw body, so they are mounted
**before** `express.json()`.

| Path | Router |
| --- | --- |
| `POST /api/public/stripe/tickets` | ticket payment webhook (raw body, no auth) |
| `POST /api/public/stripe/identity` | ID-verification webhook (raw body, no auth) |
| `POST /api/public/mux/webhook` | video transcoding webhook (raw body, no auth) |
| `/api/events` | `ticket-checkout.js` then `events.js` |
| `/api/identity` | Stripe Identity sessions + status |
| `/api/jobs`, `/api/polls`, `/api/questions` | jobs, polls & Q&A |
| `/api/trust`, `/api/achievements`, `/api/announcements` | trust score, badges/XP, news |
| `/api/search` | cross-entity search |
| `/api/dating`, `/api/radio`, `/api/games` | dating, radio, games |
| `/api/monetization` | earnings, tiers, tips, payouts |
| `/api/videos`, `/api/channels` | KliqTube |

Also on: Helmet, gzip, CORS from `CORS_ORIGINS`, 300 req/min per IP rate limit,
JSON 404s, a non-leaking error handler, and graceful shutdown.

Already have an Express app? Import instead of running this file:

```js
const { mountKliq365 } = require('./server');
mountKliq365(app);   // remember to mount the three webhooks before express.json()
```

## 5. Stripe

Two webhook endpoints in the Stripe dashboard, both pointing at your public URL:

| Endpoint | Events | Secret goes in |
| --- | --- | --- |
| `/api/public/stripe/tickets` | `checkout.session.completed` | `STRIPE_TICKET_WEBHOOK_SECRET` |
| `/api/public/stripe/identity` | `identity.verification_session.verified`, `.requires_input`, `.canceled` | `STRIPE_IDENTITY_WEBHOOK_SECRET` |

Enable **Identity** on the Stripe account for the second one. Paid tickets are
only inserted after Stripe confirms payment, and the insert is idempotent on the
Checkout session id, so a retried webhook can't double-issue.

## 6. Search

After `npm run migrate`, set `KLIQ_SEARCH_FTS=1` to use the indexed
full-text columns. Without it the API falls back to `ILIKE` scans, which are
fine for small datasets.

## 7. Badge progress

`server/lib/badges.js` is already called from video publishing and tips. Add
more anywhere in your own code:

```js
const badges = require('./lib/badges')(require('./db'));
badges.onEvent(userId, 'post.created');   // fire-and-forget
badges.touchStreak(userId);               // daily streak
await badges.backfill();                  // recompute from existing data
```

Event names live in `EVENT_MAP` at the top of that file.

## 8. Frontend

Set `VITE_KLIQ_API_URL` to this API's URL. With it set the app calls the real
endpoints; without it, it runs on local demo data.
