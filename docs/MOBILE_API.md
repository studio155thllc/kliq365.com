# KLIQ365 Mobile API

Base URL: `https://kliq365com-production.up.railway.app/api/mobile`

All authenticated requests:

```
Authorization: Bearer {jwt_access_token}
X-Device-ID: {device_uuid}
X-App-Version: {semver}
X-Platform: ios | android
Content-Type: application/json
```

Realtime uses **Socket.IO** at the same host (`/socket.io/`), not raw WebSocket. Pass JWT in the handshake: `auth: { token }`.

## Web preview / browser testing

CORS applies only in browsers (Vercel previews, Expo web, etc.). Native iOS/Android builds are unaffected.

The Railway API allows:

- Production: `kliq365.com`, `FRONTEND_URL`, `CORS_ORIGINS`
- Previews: `*.vercel.app`, `*.up.railway.app`, `*.cursor.com` (auto)
- Preflight headers: `Authorization`, `X-Device-ID`, `X-App-Version`, `X-Platform`

If a preview still fails, add its exact origin to `CORS_ORIGINS` on Railway.

## Authentication

| Method | Path | Body |
|--------|------|------|
| POST | `/auth/login` | `{ email, password, device_id, app_version, platform }` |
| POST | `/auth/register` | `{ email, password, name?, username?, device_id, app_version, platform }` |
| POST | `/auth/refresh` | `{ refresh_token }` |
| POST | `/auth/logout` | `{ device_id, refresh_token? }` |

Login response: `{ token, refresh_token, user, expires_in: 3600 }`

Access tokens expire in 1 hour. Use refresh before expiry.

## Device registration (push)

| Method | Path |
|--------|------|
| POST | `/device/register` |
| PUT | `/device/:device_id` |
| GET | `/device/list` |
| DELETE | `/device/:device_id` |
| POST | `/notifications/register` |
| DELETE | `/notifications/register` |

Body: `{ device_id, platform, os_version, app_version, fcm_token?, apns_token? }`

## Feed engagement

| Method | Path |
|--------|------|
| GET | `/posts/:id` |
| POST | `/posts/:id/like` |
| POST | `/posts/:id/unlike` |
| GET | `/posts/:id/comments` |
| POST | `/posts/:id/comments` (alias: `/posts/:id/comment`) |

All feed engagement routes are under **`/api/mobile/posts/`**, not `/api/posts/`.

Feed list returns `next_cursor`, `next_page_cursor`, and `has_more`.

## App version

| Method | Path |
|--------|------|
| GET | `/app/version?platform=ios&current_version=1.0.0` |
| GET | `/app/latest?platform=ios` |
| GET | `/app/update-required?platform=ios&current_version=0.9.0` |

Configure via env: `MOBILE_IOS_LATEST_VERSION`, `MOBILE_IOS_MIN_VERSION`, `MOBILE_ANDROID_*`, `MOBILE_CHANGELOG`.

## Feed & posts

| Method | Path |
|--------|------|
| GET | `/posts?page=1&limit=20` |
| POST | `/posts` |

## Search

`GET /search?q=hashtag&type=posts|users|hashtags|all`

Uses Mongo + Typesense union (same strategy as web `/api/search`).

## Messages

| Method | Path |
|--------|------|
| GET | `/messages/threads?page=1` |
| GET | `/messages/threads/:thread_id?limit=50` |
| POST | `/messages/threads/:thread_id/send` |
| POST | `/messages/:thread_id/send` (alias) |

`thread_id` is `thread-{username}` or the peer username.

Socket events: `message:new`, `notification`.

## Calls (Agora)

| Method | Path |
|--------|------|
| POST | `/calls/token` |
| GET | `/calls/incoming` |
| POST | `/calls/incoming` |

## Analytics

| Method | Path |
|--------|------|
| POST | `/analytics/track` |
| POST | `/analytics/crash` |

Crash reports forward to GlitchTip/Sentry when configured.

## Config

`GET /config?platform=ios` — API URLs, feature flags, min version, Agora app id.
