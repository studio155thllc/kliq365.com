# Kliq365 Roadmap

## Constraints
- Keep this Lovable project private. Do not enable public remixing or public publishing without explicit approval.
- No Lovable lock-in: all enhancements must be standalone, copy-pasteable into the Cursor repo (studio155thllc/kliq365.com), no Lovable backend dependencies, no watermarks. Deployments stay on Railway/Vercel/GoDaddy.

## Product Goal
- Kliq365 is a social platform that should function like Instagram/TikTok/Facebook but better.

## Enhancements Built (standalone, in src/kliq365/)
- [x] Creator-first social feed (posts, photo/video, likes, comments, responsive shell)
- [x] User profiles with follow/followers + per-user posts
- [x] Stories (24-hour story bar + fullscreen auto-advancing viewer)
- [x] Reels (vertical short-form video, autoplay on scroll, like/mute)
- [x] Direct messaging (1:1 + group threads, unread badges)
- [x] Notifications (likes, comments, follows, mentions, live) + mark all read
- [x] Explore / discovery grid (search + trending hashtags)
- [x] Live streaming (live grid + stream room with live chat)
- [x] Marketplace (category filters, listings, buy action)
- [x] Creator analytics dashboard (KPIs, 14-day chart, top posts)
- [x] Push notifications (Web Push opt-in + backend subscribe hook)
- [x] Dark/light theme toggle (persisted)
- [x] AI assistant + content moderation on publish
- [x] Communities ("Kliqs") — category filters, join/leave, community room with posts
- [x] PWA install support (manifest, service worker, offline page, app icons, install prompt)
- [x] Earn: tips, membership tiers, supporters, wallet and payouts
- [x] KliqTube (long-form video): upload to Mux/Cloudflare Stream, HLS playback, channels, subscriptions, likes, comments, deduped views — real Postgres schema + Express routes in `server/`
- [x] Dating (rebuilt): swipe deck w/ compatibility, mutual-like matching, match chat, profile/prefs editor — Postgres schema + Express routes in `server/`
- [x] Radio (rebuilt): station directory w/ genre filters, live listener heartbeats, follow, persistent now-playing bar — Postgres schema + Express routes in `server/`
- [x] Games (rebuilt): game hub w/ categories, leaderboards, personal best, friend challenges (send/accept/decline) — Postgres schema + Express routes in `server/`

## Open Tasks
- [ ] All Kliq365 code is copied into the Cursor repo (studio155thllc/kliq365.com)
- [x] Connect/access GitHub repository for Kliq365 code
- [ ] Audit and fix Kliq365.com bugs
- [ ] Prepare and publish web app
- [ ] Plan App Store / Google Play submission path

## Latest batch (built)
- Events & ticketing, Jobs & collabs, Polls & Q&A, Verification/trust, Advanced search, Badges & levels, Camera effects, News/announcements
- Backend: server/sql/community-suite.sql + server/routes/{events,jobs,polls,trust,achievements,announcements,search}.js, README-community-suite.md
- Remaining: paid ticket payments, KYC for ID verification, badge progress hooks, tsvector search indexes

## Platform architecture (built)
- [x] Microservice split: graph, feed, notifications, realtime, moderation, media, legacy — one codebase, run as one process (KLIQ_MODE=mono) or scaled per service (KLIQ_MODE=service)
- [x] Service RPC layer with timeouts, jittered retries, per-target circuit breaker, shared-secret internal auth
- [x] Transactional outbox event bus on Postgres (LISTEN/NOTIFY + SKIP LOCKED + per-consumer inbox dedupe + backoff + dead-letter)
- [x] Hybrid feed fan-out (write for normal accounts, read-merge above KLIQ_FANOUT_LIMIT) with recency/velocity/affinity ranking + author diversity
- [x] Two-tier cache (in-process LRU + optional Redis) with single-flight
- [x] Idempotency-Key middleware, W3C trace propagation, JSON logs, Prometheus /metrics, /healthz + /readyz
- [x] Async moderation pipeline (auto-clear / auto-block / human queue)
- [x] Realtime SSE per user with cross-pod delivery
- [x] server/sql/platform.sql + migration runner ordering

## Native apps (built)
- [x] iOS: Swift + SwiftUI app (APIClient, Keychain session, SSE realtime, ranked feed, engagement beacons, Info.plist permissions)
- [x] Android: Kotlin + Jetpack Compose app (OkHttp API client, EncryptedSharedPreferences session, SSE realtime, feed ViewModel, manifest + deep links, Gradle release config)
- [ ] Apple Developer + Google Play accounts, icons/screenshots, APNs key + Firebase push credentials, store listings
