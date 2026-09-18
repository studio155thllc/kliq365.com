# Backend mobile API (`backend/src`)

Modular mobile surface mounted at `/api/mobile`.

```
src/
├── routes/mobile/
│   ├── index.js          — mounts all routers + device rate limit + error handler
│   ├── auth.js           — login, register, refresh, logout
│   ├── device.js         — device registration
│   ├── notifications.js  — FCM/APNs token register/remove
│   ├── feed.js           — posts, likes, comments
│   ├── search.js         — Typesense + Mongo search
│   ├── messages.js       — threads, send
│   ├── calls.js          — Agora RTC tokens, incoming calls
│   ├── version.js        — app update checking (`/app/version`)
│   ├── analytics.js      — event tracking, crash reports
│   └── config.js         — remote config / feature flags
├── middleware/
│   ├── mobileAuth.js     — JWT gate + X-Device-ID context
│   ├── rateLimit.js      — per-device rate limiting
│   └── errorHandler.js   — JSON errors → GlitchTip/Sentry
└── utils/
    ├── tokenManager.js   — JWT + refresh token lifecycle
    ├── agoraToken.js     — RTC token generation
    ├── typesenseClient.js
    ├── deviceRegistry.js
    └── mobileHelpers.js  — response formatters, semver, headers
```

Legacy re-exports remain in `backend/lib/mobileRoutes.js` for compatibility.
