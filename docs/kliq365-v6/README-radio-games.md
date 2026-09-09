# Kliq365 Radio + Games — backend setup (Railway/Postgres)

Two Express route modules for the existing kliq365.com server. Same pattern as
monetization/dating/kliqtube — factory functions that take your existing `pg` pool.

## 1. Copy files

```
server/sql/radio.sql       -> run against your Railway Postgres
server/sql/games.sql       -> run against your Railway Postgres
server/routes/radio.js     -> Express router
server/routes/games.js     -> Express router
```

## 2. Create tables

```bash
psql $DATABASE_URL -f server/sql/radio.sql
psql $DATABASE_URL -f server/sql/games.sql
```

Both assume your existing `users(id, username, display_name, avatar_url, ...)`
table with **UUID** ids (same assumption as dating.sql).

## 3. Mount the routers

```js
const radioRouter = require('./routes/radio');
const gamesRouter = require('./routes/games');
app.use('/api/radio', radioRouter(pool));
app.use('/api/games', gamesRouter(pool));
```

All routes require the JWT middleware from `server/middleware/auth.js`.

## 4. Frontend

Point the app at the API — demo mode turns off automatically:

```
VITE_KLIQ_API_URL=https://your-api.up.railway.app
```

## Endpoints

### Radio (`/api/radio`)
| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/stations?genre=` | — | `KliqStation[]` with live listener counts |
| GET | `/stations/:slug` | — | station + current track |
| POST | `/stations/:slug/follow` | — | updated station |
| POST | `/stations/:slug/listen` | — | `{ listeners }` — heartbeat every ~30s while playing |

**Music rights:** `radio_tracks.rights` is `creator_owned` | `licensed` |
`public_domain`. Streaming commercial catalogue music requires
public-performance licensing (SoundExchange, ASCAP/BMI/SESAC in the US) — sort
licensing before hosting third-party music. Creator-owned audio is fine as-is.

**Live streams:** put an HLS or MP3 (Icecast-style) URL in
`radio_stations.stream_url`. The web player uses a plain `<audio>` element, so
MP3/AAC streams work everywhere; HLS needs hls.js on non-Safari browsers.

### Games (`/api/games`)
| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/?category=` | — | games with my best score + player counts |
| GET | `/:slug/leaderboard` | — | top 50 `{ rank, user, score, me }` |
| POST | `/:slug/scores` | `{ score }` | `{ best }` — keeps personal best |
| GET | `/challenges` | — | challenges involving me |
| POST | `/:slug/challenges` | `{ username }` | created challenge |
| POST | `/challenges/:id/respond` | `{ accept }` | updated status |

Seed a few games with `INSERT INTO games (slug, title, description, cover_url,
category, play_url) VALUES (...)`. `play_url` is where the playable build
(WebGL/HTML5 bundle) lives — the frontend shows it in the game detail page.
