# Kliq365 Earn — real server endpoints

Copy these three files into your Railway/Express backend:

```
server/sql/monetization.sql        -> run once against your database
server/middleware/auth.js          -> or reuse your existing auth middleware
server/routes/monetization.js      -> the API
```

## 1. Create the tables

```bash
psql "$DATABASE_URL" -f server/sql/monetization.sql
```

Tables: `membership_tiers`, `tier_subscriptions`, `tips`, `payouts`, `shop_sales`.
They join to your existing `users` table on `users.id` (columns used:
`id, username, display_name, avatar_url, verified` — rename in the SQL of
`routes/monetization.js` if yours differ).

## 2. Mount the router

```js
const monetization = require('./routes/monetization');
app.use('/api/monetization', monetization);
```

Dependencies: `npm i pg jsonwebtoken`
Env vars: `DATABASE_URL`, `JWT_SECRET` (set `PGSSL=disable` for local Postgres).

## 3. Endpoints

| Method | Path | Body / Query | Returns |
| --- | --- | --- | --- |
| GET | `/api/monetization/earnings` | – | balance, tips, subs, sales, month change, supporters, payouts |
| GET | `/api/monetization/tiers` | `?username=` (optional) | membership tiers with live subscriber counts |
| POST | `/api/monetization/tiers/:tierId/subscribe` | – | updated tier (join / cancel toggle) |
| POST | `/api/monetization/tip` | `{ username, amountCents, note? }` | `{ ok: true }` |
| POST | `/api/monetization/payout` | – | `{ ok: true, amountCents }` |

All require `Authorization: Bearer <jwt>`.

## 4. Turn the frontend onto real data

Set the API base URL in the web app env:

```
VITE_KLIQ_API_URL=https://api.kliq365.com
```

With that set, `src/kliq365/api.ts` stops using demo data entirely and calls
the routes above. The token is read from `localStorage["kliq365_token"]`.

## 5. Add your creator tiers (real rows, no seed data shipped)

```sql
INSERT INTO membership_tiers (creator_id, name, price_cents, perks, popular, sort_order)
VALUES ('<your-user-id>', 'Supporter', 300, ARRAY['Members-only posts','Supporter badge'], false, 1),
       ('<your-user-id>', 'Insider',   900, ARRAY['Everything in Supporter','Early access','Monthly AMA'], true, 2),
       ('<your-user-id>', 'VIP',      2500, ARRAY['Everything in Insider','1:1 monthly call','Shop discounts'], false, 3);
```

## 6. Payments

`POST /tip` and `POST /payout` record the ledger rows. Charge the card in
`/tip` (Stripe PaymentIntent) and create the transfer in `/payout` at the
marked `NOTE:` lines before the insert, so money movement and the ledger
stay in sync.
