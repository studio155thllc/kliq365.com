# Kliq365 Dating — setup (Cursor / Railway)

Rebuilt dating: swipe deck with compatibility scoring, mutual-like matches,
match chat with read receipts, and a dating-profile + preferences editor.

## 1. Database

```bash
psql $DATABASE_URL -f server/sql/dating.sql
```

Creates `dating_profiles`, `dating_prefs`, `dating_swipes`, `dating_matches`,
`dating_messages`. Assumes the existing `users` table
(`id uuid, username, display_name, avatar_url, verified`).

## 2. Server

Mount next to the other Kliq365 routers in your Express entrypoint:

```js
const datingRouter = require('./routes/dating');
app.use('/api/dating', datingRouter(pool)); // pool = your existing pg Pool
```

Auth comes from `server/middleware/auth.js` (JWT Bearer → `req.user`). If your
backend already has equivalent middleware, keep yours and drop the require.

## 3. Frontend

`src/kliq365/components/Dating.tsx` plus the dating additions in `types.ts`,
`api.ts`, `demo-data.ts`, and the nav entry in `AppShell.tsx` / `KliqApp.tsx`.

Set `VITE_KLIQ_API_URL=https://<your-railway-api>` and the UI switches from
demo data to these endpoints. The session token is read from
`localStorage["kliq365_token"]`, same as the rest of the app.

## Endpoints

| Method | Path                              | Purpose                              |
| ------ | --------------------------------- | ------------------------------------ |
| GET    | /api/dating/deck                  | Swipe candidates (prefs-filtered)    |
| GET    | /api/dating/profile               | My dating profile (or null)          |
| PUT    | /api/dating/profile               | Create/update profile + prefs        |
| GET    | /api/dating/prefs                 | Discovery preferences                |
| POST   | /api/dating/swipe                 | `{ userId, direction }` → match?     |
| GET    | /api/dating/matches               | Matches, last message, unread counts |
| GET    | /api/dating/matches/:id/messages  | Chat history (marks read)            |
| POST   | /api/dating/matches/:id/messages  | Send a message                       |

## Notes

- Compatibility % = share of my interests the candidate also lists; computed in SQL.
- Distance: the schema has optional coarse `lat/lng` on `dating_profiles`
  (rounded storage recommended for privacy). Wire geocoding later; the deck
  currently returns `distanceMiles: 0` until then.
- Profile photos: `dating_profiles.photos` is a text array — upload via your
  existing media upload and store the URLs.
- Safety: add a report/block table before public launch (same pattern as
  `dating_swipes` with direction 'block', and exclude blocked users in `/deck`).
