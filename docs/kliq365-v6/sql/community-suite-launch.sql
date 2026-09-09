-- Kliq365 — launch hardening for the community suite.
-- Run AFTER server/sql/community-suite.sql:
--   psql "$DATABASE_URL" -f server/sql/community-suite-launch.sql
-- Safe to re-run.

/* ---------- 1. Paid tickets (Stripe Checkout) ---------- */
ALTER TABLE event_tickets ADD COLUMN IF NOT EXISTS payment_ref text;
CREATE UNIQUE INDEX IF NOT EXISTS event_tickets_payment_ref_idx
  ON event_tickets (payment_ref) WHERE payment_ref IS NOT NULL;

/* ---------- 2. ID verification (Stripe Identity / Persona / Veriff) ---------- */
ALTER TABLE verification_requests ADD COLUMN IF NOT EXISTS provider_ref text;
ALTER TABLE verification_requests ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
CREATE INDEX IF NOT EXISTS verification_requests_provider_ref_idx
  ON verification_requests (provider_ref);

/* ---------- 3. Badge streaks ---------- */
ALTER TABLE user_levels ADD COLUMN IF NOT EXISTS last_active date;
CREATE INDEX IF NOT EXISTS user_badges_user_idx ON user_badges (user_id);

/* ---------- 4. Full-text search indexes ---------- */
-- Posts
ALTER TABLE posts ADD COLUMN IF NOT EXISTS search tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce(content, ''))) STORED;
CREATE INDEX IF NOT EXISTS posts_search_idx ON posts USING GIN (search);
CREATE INDEX IF NOT EXISTS posts_created_at_idx ON posts (created_at DESC);

-- Videos
ALTER TABLE videos ADD COLUMN IF NOT EXISTS search tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) STORED;
CREATE INDEX IF NOT EXISTS videos_search_idx ON videos USING GIN (search);

-- Communities (kliqs)
ALTER TABLE communities ADD COLUMN IF NOT EXISTS search tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, ''))
  ) STORED;
CREATE INDEX IF NOT EXISTS communities_search_idx ON communities USING GIN (search);

-- People: trigram index keeps ILIKE fast for partial handles like "%ava%"
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS users_username_trgm_idx ON users USING GIN (username gin_trgm_ops);
CREATE INDEX IF NOT EXISTS users_display_name_trgm_idx
  ON users USING GIN (display_name gin_trgm_ops);

-- After running this, set KLIQ_SEARCH_FTS=1 so routes/search.js uses the
-- indexed path instead of the ILIKE scans.
