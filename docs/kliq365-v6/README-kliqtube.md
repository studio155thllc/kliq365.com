# KliqTube — real video backend (Railway + Postgres + Mux)

Files:

- `server/sql/kliqtube.sql` — schema (videos, likes, comments, subscriptions, views)
- `server/routes/kliqtube.js` — Express routes + Mux webhook
- `src/kliq365/components/KliqTube.tsx` — grid, watch page, upload dialog
- `src/kliq365/api.ts` — `getVideos`, `getVideo`, `uploadVideo`, `toggleVideoLike`,
  `recordVideoView`, `getVideoComments`, `addVideoComment`, `getChannel`,
  `toggleChannelSubscribe`

## 1. Database

```bash
psql "$DATABASE_URL" -f server/sql/kliqtube.sql
```

## 2. Environment variables (Railway)

```
DATABASE_URL=postgres://...
JWT_SECRET=...
APP_ORIGIN=https://kliq365.com     # CORS origin allowed to upload directly
MUX_TOKEN_ID=...
MUX_TOKEN_SECRET=...
MUX_WEBHOOK_SECRET=...             # from the Mux webhook you create
```

Create the Mux webhook pointing at `https://<your-api-domain>/api/webhooks/mux`.

## 3. Mount in Express

The webhook must be registered with the **raw** body parser, before `express.json()`:

```js
const kliqtube = require('./routes/kliqtube');

app.post('/api/webhooks/mux', express.raw({ type: '*/*' }), kliqtube.muxWebhook);
app.use(express.json());
app.use('/api', kliqtube);
```

## 4. How an upload works

1. Browser calls `POST /api/videos/upload-url` → row created with `status='processing'`,
   Mux returns a signed direct-upload URL.
2. Browser `PUT`s the file straight to Mux (progress bar; the file never touches Railway,
   so there is no request-size limit and no transcoding load on your server).
3. Browser calls `POST /api/videos/:id/finalize`.
4. Mux transcodes and calls `video.asset.ready` on your webhook → row gets `hls_url`,
   `mp4_url`, `poster_url`, `duration_seconds`, `status='ready'`.

## 5. Routes

| Method | Path | Auth |
|---|---|---|
| GET | `/api/videos?q=&channel=` | optional |
| GET | `/api/videos/:id` | optional |
| POST | `/api/videos/upload-url` | required |
| POST | `/api/videos/:id/finalize` | required |
| POST | `/api/videos/:id/like` | required |
| POST | `/api/videos/:id/view` | optional (deduped per viewer per day) |
| GET | `/api/videos/:id/comments` | public |
| POST | `/api/videos/:id/comments` | required |
| GET | `/api/channels/:username` | optional |
| POST | `/api/channels/:username/subscribe` | required |
| POST | `/api/webhooks/mux` | signature-verified |

## 6. Using Cloudflare Stream instead of Mux

Swap only the two host calls in `server/routes/kliqtube.js`:

```js
// upload ticket
const r = await fetch(
  `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/stream/direct_upload`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.CF_STREAM_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ maxDurationSeconds: 3600, meta: { videoId: String(row.id) } }),
  },
);
const { result } = await r.json();  // result.uploadURL, result.uid
```

Webhook events arrive as `{ uid, status: { state: 'ready' }, duration, meta }`; set
`hls_url = https://customer-<code>.cloudflarestream.com/<uid>/manifest/video.m3u8` and
`poster_url = .../<uid>/thumbnails/thumbnail.jpg`.

## 7. Frontend

Set `VITE_KLIQ_API_URL=https://<your-api-domain>` in the web app. With it set, every
KliqTube screen uses real data; without it the UI runs on local demo data for design review.
