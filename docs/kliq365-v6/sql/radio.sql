-- Kliq365 Radio — PostgreSQL schema (run after users table exists).
-- psql $DATABASE_URL -f server/sql/radio.sql
--
-- Stations only carry creator-owned or properly licensed audio. Store a
-- rights flag per track so unlicensed catalogue content can't be uploaded
-- silently.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS radio_stations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  genre         TEXT NOT NULL DEFAULT 'General',
  cover_url     TEXT,
  -- HLS/MP3 live stream URL; NULL = playlist-only / off air.
  stream_url    TEXT,
  host_user_id  UUID REFERENCES users(id) ON DELETE SET NULL,
  is_live       BOOLEAN NOT NULL DEFAULT false,
  listeners     INT NOT NULL DEFAULT 0, -- cached counter; refreshed by heartbeats
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS radio_tracks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id  UUID NOT NULL REFERENCES radio_stations(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  artist      TEXT NOT NULL,
  duration_s  INT NOT NULL DEFAULT 0,
  artwork_url TEXT,
  audio_url   TEXT NOT NULL,
  -- 'creator_owned' | 'licensed' | 'public_domain'
  rights      TEXT NOT NULL DEFAULT 'creator_owned'
              CHECK (rights IN ('creator_owned', 'licensed', 'public_domain')),
  position    INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS radio_follows (
  station_id UUID NOT NULL REFERENCES radio_stations(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (station_id, user_id)
);

-- Heartbeats expire after 60s; listeners = live heartbeats.
CREATE TABLE IF NOT EXISTS radio_listeners (
  station_id UUID NOT NULL REFERENCES radio_stations(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  heard_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (station_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_radio_tracks_station ON radio_tracks(station_id, position);
CREATE INDEX IF NOT EXISTS idx_radio_listeners_heard ON radio_listeners(heard_at);
