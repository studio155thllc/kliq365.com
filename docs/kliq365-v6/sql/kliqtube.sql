-- Kliq365 — KliqTube schema (PostgreSQL / Railway).
-- Run once:  psql "$DATABASE_URL" -f server/sql/kliqtube.sql
-- Assumes an existing `users` table with (id, username, display_name, avatar_url, verified).

CREATE TABLE IF NOT EXISTS videos (
  id                SERIAL PRIMARY KEY,
  author_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title             VARCHAR(140) NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  visibility        VARCHAR(10) NOT NULL DEFAULT 'public'
                      CHECK (visibility IN ('public','unlisted','private')),
  status            VARCHAR(12) NOT NULL DEFAULT 'processing'
                      CHECK (status IN ('processing','ready','failed')),
  -- Video host (Mux or Cloudflare Stream) identifiers
  provider          VARCHAR(20) NOT NULL DEFAULT 'mux',
  upload_id         TEXT,          -- direct-upload id returned when the ticket is created
  asset_id          TEXT,          -- provider asset id (set by webhook)
  playback_id       TEXT,          -- provider playback id (set by webhook)
  hls_url           TEXT,
  mp4_url           TEXT,
  poster_url        TEXT,
  duration_seconds  INTEGER NOT NULL DEFAULT 0,
  views_count       INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS videos_author_idx  ON videos (author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS videos_public_idx  ON videos (created_at DESC)
  WHERE visibility = 'public' AND status = 'ready';
CREATE UNIQUE INDEX IF NOT EXISTS videos_upload_idx ON videos (upload_id) WHERE upload_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS video_likes (
  video_id   INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (video_id, user_id)
);

CREATE TABLE IF NOT EXISTS video_comments (
  id         SERIAL PRIMARY KEY,
  video_id   INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  author_id  INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  text       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS video_comments_idx ON video_comments (video_id, created_at DESC);

CREATE TABLE IF NOT EXISTS video_comment_likes (
  comment_id INTEGER NOT NULL REFERENCES video_comments(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (comment_id, user_id)
);

CREATE TABLE IF NOT EXISTS channel_subscriptions (
  channel_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscriber_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (channel_id, subscriber_id)
);

-- One view row per (video, viewer/session) per day keeps counts honest.
CREATE TABLE IF NOT EXISTS video_views (
  id         BIGSERIAL PRIMARY KEY,
  video_id   INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  viewer_key TEXT NOT NULL,           -- user id or hashed ip+ua for anonymous
  day        DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS video_views_unique_idx
  ON video_views (video_id, viewer_key, day);
