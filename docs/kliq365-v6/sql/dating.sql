-- Kliq365 Dating — Postgres schema for Railway.
-- Run once: psql $DATABASE_URL -f server/sql/dating.sql
-- Assumes an existing users table: users(id, username, display_name, avatar_url, verified).

CREATE TABLE IF NOT EXISTS dating_profiles (
  user_id        UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  age            INT NOT NULL CHECK (age >= 18 AND age <= 99),
  location       TEXT NOT NULL DEFAULT '',
  -- Optional coarse geo for distance sorting (store rounded to ~1km for privacy).
  lat            DOUBLE PRECISION,
  lng            DOUBLE PRECISION,
  bio            TEXT NOT NULL DEFAULT '' CHECK (char_length(bio) <= 300),
  interests      TEXT[] NOT NULL DEFAULT '{}',
  looking_for    TEXT NOT NULL DEFAULT 'Long-term',
  photos         TEXT[] NOT NULL DEFAULT '{}',
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dating_prefs (
  user_id            UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  min_age            INT NOT NULL DEFAULT 18,
  max_age            INT NOT NULL DEFAULT 80,
  max_distance_miles INT NOT NULL DEFAULT 50,
  show_me            TEXT NOT NULL DEFAULT 'everyone' CHECK (show_me IN ('everyone','women','men')),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per (swiper, target); direction is like|pass. Rewriting a swipe updates the row.
CREATE TABLE IF NOT EXISTS dating_swipes (
  swiper_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  direction  TEXT NOT NULL CHECK (direction IN ('like','pass')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (swiper_id, target_id),
  CHECK (swiper_id <> target_id)
);
CREATE INDEX IF NOT EXISTS idx_dating_swipes_target ON dating_swipes(target_id) WHERE direction = 'like';

-- A match exists when both directions are 'like'. Store the pair ordered (low, high)
-- so the pair is unique regardless of who liked first.
CREATE TABLE IF NOT EXISTS dating_matches (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_low    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_high   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_low, user_high),
  CHECK (user_low < user_high)
);

CREATE TABLE IF NOT EXISTS dating_messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id   UUID NOT NULL REFERENCES dating_matches(id) ON DELETE CASCADE,
  sender_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text       TEXT NOT NULL CHECK (char_length(text) BETWEEN 1 AND 2000),
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_dating_messages_match ON dating_messages(match_id, created_at);
