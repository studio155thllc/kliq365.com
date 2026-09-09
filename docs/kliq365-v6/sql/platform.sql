-- ============================================================
-- Kliq365 platform tables: event bus, idempotency, feed store,
-- notifications, moderation queue, service audit.
-- Idempotent: safe to run on every deploy.
-- ============================================================

-- ---------- transactional outbox ----------
create table if not exists kliq_outbox (
  id            bigserial primary key,
  topic         text        not null,
  payload       jsonb       not null default '{}'::jsonb,
  actor_id      uuid,
  trace_id      text,
  status        text        not null default 'pending',
  attempts      int         not null default 0,
  last_error    text,
  available_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  processed_at  timestamptz
);
create index if not exists kliq_outbox_ready_idx
  on kliq_outbox (available_at) where status = 'pending';
create index if not exists kliq_outbox_topic_idx on kliq_outbox (topic, created_at desc);

-- ---------- consumer de-duplication (effectively exactly-once) ----------
create table if not exists kliq_inbox (
  event_id   bigint      not null,
  consumer   text        not null,
  handled_at timestamptz not null default now(),
  primary key (event_id, consumer)
);

-- ---------- idempotent HTTP writes ----------
create table if not exists kliq_idempotency (
  key         text        not null,
  scope       text        not null,
  fingerprint text        not null,
  status      text        not null default 'in_progress',
  response    jsonb,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '24 hours',
  primary key (key, scope)
);
create index if not exists kliq_idempotency_expiry_idx on kliq_idempotency (expires_at);

-- ---------- social graph (read-optimised, denormalised counters) ----------
create table if not exists kliq_follows (
  follower_id uuid        not null,
  followee_id uuid        not null,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id)
);
create index if not exists kliq_follows_followee_idx on kliq_follows (followee_id, created_at desc);

create table if not exists kliq_graph_counts (
  user_id    uuid primary key,
  followers  bigint not null default 0,
  following  bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- ---------- materialised timeline (fan-out on write) ----------
create table if not exists kliq_feed_entries (
  user_id    uuid        not null,
  post_id    uuid        not null,
  author_id  uuid        not null,
  score      double precision not null default 0,
  reason     text        not null default 'following',
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists kliq_feed_rank_idx
  on kliq_feed_entries (user_id, score desc, created_at desc);

-- Signals used by the ranker (views, dwell, likes, shares).
create table if not exists kliq_post_signals (
  post_id     uuid primary key,
  author_id   uuid,
  impressions bigint not null default 0,
  likes       bigint not null default 0,
  comments    bigint not null default 0,
  shares      bigint not null default 0,
  dwell_ms    bigint not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- notifications ----------
create table if not exists kliq_notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid        not null,
  kind       text        not null,
  title      text        not null,
  body       text,
  link       text,
  actor_id   uuid,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists kliq_notifications_user_idx
  on kliq_notifications (user_id, created_at desc);

-- ---------- moderation ----------
create table if not exists kliq_moderation_cases (
  id          uuid primary key default gen_random_uuid(),
  subject_type text       not null,
  subject_id   text       not null,
  reporter_id  uuid,
  reason       text,
  verdict      text       not null default 'pending',
  score        double precision not null default 0,
  labels       jsonb      not null default '[]'::jsonb,
  decided_by   text,
  created_at   timestamptz not null default now(),
  decided_at   timestamptz
);
create index if not exists kliq_moderation_open_idx
  on kliq_moderation_cases (created_at desc) where verdict = 'pending';

-- ---------- service audit trail ----------
create table if not exists kliq_service_audit (
  id         bigserial primary key,
  service    text not null,
  action     text not null,
  actor_id   uuid,
  trace_id   text,
  detail     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists kliq_service_audit_idx on kliq_service_audit (service, created_at desc);
