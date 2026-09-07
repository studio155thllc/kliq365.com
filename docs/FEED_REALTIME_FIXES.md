# KLIQ365 Fixes — Feed, Realtime, DB Fallback Alerting

Grounded in the actual codebase (`kliq365_com-main.zip`), fixing the three gaps identified:

1. **Feed was global/unfiltered** — showed every post from every user, ignoring the
   already-built `follows` system entirely.
2. **No real-time anything** — messages, notifications, feed updates were fetch-on-load
   only. No WebSocket, SSE, or even polling existed anywhere in the codebase.
3. **Silent DB fallback risk** — if `MONGODB_URI` is unset/unreachable, the app falls back
   to an in-memory store with only a console.warn — no alert, easy to miss in production.

## Files in this package

```
backend/lib/realtime.js       NEW  — Socket.IO server, Redis adapter, JWT auth, emit helpers
src/lib/socket.js             NEW  — client-side socket singleton (matches your authToken pattern)
src/hooks/useRealtime.js      NEW  — React hook: messages, notifications, presence, typing
PATCH_server.js.md            PATCH instructions for backend/server.js (feed fix + wiring)
PATCH_mongo.js.md             PATCH instructions for backend/db/mongo.js (Sentry alerting)
```

## Why patches instead of full-file replacements for server.js and mongo.js

Those two files are large (server.js is 2000 lines) and actively maintained — replacing
them wholesale risked silently dropping something. The `.md` patch files give Cursor exact
`FIND` / `REPLACE` blocks lifted verbatim from your actual current file, so they'll match
cleanly and you can review each change before accepting it.

## How to apply, in order

### 1. Copy the new files
Drop these three files into your repo at the exact paths shown above. No editing needed —
they're self-contained.

### 2. Install dependencies
```bash
npm install socket.io socket.io-client @socket.io/redis-adapter
# only if not already present (used by the mongo.js alerting patch):
npm install @sentry/node
```

### 3. Apply PATCH_server.js.md
Open `backend/server.js` and `PATCH_server.js.md` side by side in Cursor. Each numbered
section has a `FIND` block (your current code) and a `REPLACE WITH` block. Apply in order —
sections 2 and 4 depend on each other being in the same function scope.

Fastest way in Cursor: select a `FIND` block, ask Cursor to "replace this with [paste the
REPLACE WITH block]" — since the FIND text is copied verbatim from your file it should
match uniquely.

### 4. Apply PATCH_mongo.js.md
Same process, smaller file, 3 changes.

### 5. Set environment variables (Railway)
- `REDIS_URL` — you likely already have this (it's required for multi-instance per your
  own `railway.toml` comment). The realtime layer reuses it.
- `SENTRY_DSN` — only needed if you want the fallback alerting in step 4 to actually fire.
  Safe no-op without it.

### 6. Wire the frontend hook in
Call `useRealtime()` once near your app shell (wherever `DesktopApp`/`MobileApp` root
components live) so the socket connects as soon as a user is logged in. Then in your
message inbox / notification components, `useEffect` off `lastMessage` /
`lastNotification` to update local state or invalidate your data-fetching cache — see the
usage example in the hook's file comment.

## What this does NOT fix (scope check)

- **Real engagement-based ranking** — the feed ranking in the patch uses recency decay
  only, because your `posts` schema has no `likes_count`/`comments_count` fields yet. The
  scoring function is written so you can drop those in later (`scorePost()` in the patch)
  without restructuring anything.
- **Typing/presence persistence** — those are ephemeral (Socket.IO memory only), which is
  correct for this use case — no need to store "is typing" in Mongo.
- **Horizontal scale beyond Railway replicas** — the Redis adapter handles multi-replica
  fanout on Railway specifically; if you ever move the realtime layer to a different
  platform, re-check compatibility.

## Testing checklist before deploy

- [ ] `npm run test:backend` still passes after the server.js patch
- [ ] Two browser sessions, two different users who follow each other: post from A, confirm
      B's feed shows it and B gets a `notification:new` push
- [ ] DM from A to B while both tabs open: B receives `message:new` without refreshing
- [ ] Kill `MONGODB_URI` locally, confirm `alertOnFallback` fires (check console; check
      Sentry if DSN is set) instead of just the existing warn
- [ ] If you run >1 Railway replica: confirm a message sent to a user connected on replica 2
      arrives even though it was emitted from replica 1 (this is what the Redis adapter is
      for — test this one specifically, it's the easiest thing to get subtly wrong)
