-- Kliq365 Games — PostgreSQL schema (run after users table exists).
-- psql $DATABASE_URL -f server/sql/games.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS games (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_url   TEXT,
  category    TEXT NOT NULL DEFAULT 'Arcade',
  -- Where the playable build lives (iframe/unity/webgl bundle URL).
  play_url    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One best score per user per game.
CREATE TABLE IF NOT EXISTS game_scores (
  game_id    UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  best_score BIGINT NOT NULL DEFAULT 0,
  plays      INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (game_id, user_id)
);

CREATE TABLE IF NOT EXISTS game_challenges (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id    UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  from_user  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending', 'accepted', 'completed', 'declined')),
  from_score BIGINT,
  to_score   BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '24 hours'
);

CREATE INDEX IF NOT EXISTS idx_game_scores_board ON game_scores(game_id, best_score DESC);
CREATE INDEX IF NOT EXISTS idx_game_challenges_to ON game_challenges(to_user, status);
