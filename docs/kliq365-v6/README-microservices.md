# Kliq365 platform architecture

A microservice architecture that runs as **one process or many** from the same
codebase. No Kafka, no service mesh, no third-party UI dependency — just Node, Express
and Postgres (Redis optional).

## Services

| Service | Path | Owns |
|---|---|---|
| `graph` | `/api/graph` | follows, followers, counters |
| `feed` | `/api/feed` | timeline fan-out, ranking, engagement signals |
| `notifications` | `/api/notifications` | in-app notifications, unread counts |
| `realtime` | `/api/realtime/stream` | per-user SSE, cross-pod push via NOTIFY |
| `moderation` | `/api/moderation` | auto-scoring, report queue, verdicts |
| `media` | `/api/media` | direct-upload tickets (Mux / Cloudflare Stream) |
| `legacy` | `/api/*` | events, jobs, polls, trust, search, dating, radio, games, monetization, KliqTube |

## Two deployment shapes

```bash
# One Railway service, everything inside (default, cheapest)
KLIQ_MODE=mono npm start

# Scale a hot service on its own
KLIQ_MODE=service KLIQ_SERVICE=feed  npm start
KLIQ_MODE=service KLIQ_SERVICE=graph npm start
```

In service mode each pod finds its peers through env vars:

```
KLIQ_SVC_GRAPH_URL=https://kliq-graph.up.railway.app
KLIQ_SVC_FEED_URL=https://kliq-feed.up.railway.app
KLIQ_INTERNAL_TOKEN=<shared secret for /rpc/* calls>
```

Application code calls `rpc.call('graph', 'followers', { userId })` and never
knows which mode it's in.

## Platform building blocks (`server/platform/`)

- **rpc.js** — in-process or HTTP RPC, timeouts, jittered retries, per-target circuit breaker.
- **bus.js** — transactional outbox on Postgres: events are written inside your
  transaction, dispatched with `FOR UPDATE SKIP LOCKED`, delivered instantly via
  `LISTEN/NOTIFY`, deduped per consumer in `kliq_inbox`, retried with backoff and
  dead-lettered after 8 attempts.
- **cache.js** — in-process LRU in front of optional Redis, with single-flight so a
  hot key never stampedes Postgres.
- **idempotency.js** — `Idempotency-Key` support so a retried POST never double-charges.
- **tracing.js** — W3C `traceparent` propagated across every hop and log line.
- **metrics.js** — Prometheus text at `GET /metrics` on every pod.
- **logger.js** — one JSON object per line, trace-correlated.
- **circuit-breaker.js** — closed → open → half-open per downstream.

Health: `GET /healthz` (liveness), `GET /readyz` (DB + breaker state).

## Event flow example

1. A post is created → `bus.publish(client, 'post.created', {...})` inside the same transaction.
2. Dispatcher picks it up in milliseconds.
3. `feed.fanout` writes the post into follower timelines (skipped above
   `KLIQ_FANOUT_LIMIT` followers — those are merged at read time).
4. `moderation.autoreview` scores the text and auto-clears/blocks/queues it.
5. `notifications.*` writes notifications and pushes them over SSE.

Each consumer is independent: one failing handler retries on its own without
blocking the others.

## Setup

```bash
cd server
npm install
DATABASE_URL=... node scripts/migrate.js   # applies platform.sql first
npm start
```

Optional env: `REDIS_URL`, `KLIQ_FANOUT_LIMIT`, `KLIQ_FEED_HALF_LIFE_HOURS`,
`KLIQ_RPC_TIMEOUT_MS`, `KLIQ_BUS_POLL_MS`, `KLIQ_MEDIA_PROVIDER`, `LOG_LEVEL`.
