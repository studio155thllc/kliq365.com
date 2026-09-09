-- Kliq365 — Events, Jobs, Polls & Q&A, Trust/Verification, Badges, Announcements.
-- Run once against your Railway Postgres:  psql "$DATABASE_URL" -f server/sql/community-suite.sql
-- Assumes users(id uuid primary key, username text, display_name text, avatar_url text, verified boolean).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

/* ---------------- Events & ticketing ---------------- */

CREATE TABLE IF NOT EXISTS events (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text UNIQUE NOT NULL,
  host_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         text NOT NULL,
  description   text NOT NULL DEFAULT '',
  cover_url     text,
  category      text NOT NULL DEFAULT 'Community',
  starts_at     timestamptz NOT NULL,
  ends_at       timestamptz,
  venue         text NOT NULL DEFAULT '',
  city          text NOT NULL DEFAULT '',
  is_online     boolean NOT NULL DEFAULT false,
  currency      text NOT NULL DEFAULT 'USD',
  capacity      integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_starts_idx ON events (starts_at);

CREATE TABLE IF NOT EXISTS event_ticket_types (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id     uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name         text NOT NULL,
  price_cents  integer NOT NULL DEFAULT 0,
  quantity     integer NOT NULL DEFAULT 0,
  sold         integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS event_rsvps (
  event_id   uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, user_id)
);

CREATE TABLE IF NOT EXISTS event_tickets (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id       uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  ticket_type_id uuid NOT NULL REFERENCES event_ticket_types(id) ON DELETE CASCADE,
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code           text UNIQUE NOT NULL,
  amount_cents   integer NOT NULL DEFAULT 0,
  -- 'free' | 'paid' | 'refunded'. Paid tickets should only be inserted after
  -- your payment provider confirms the charge.
  status         text NOT NULL DEFAULT 'free',
  created_at     timestamptz NOT NULL DEFAULT now()
);

/* ---------------- Jobs & collabs ---------------- */

CREATE TABLE IF NOT EXISTS jobs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text UNIQUE NOT NULL,
  poster_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  org         text NOT NULL,
  org_logo_url text,
  type        text NOT NULL DEFAULT 'Paid gig',
  location    text NOT NULL DEFAULT 'Remote',
  remote      boolean NOT NULL DEFAULT true,
  pay_range   text NOT NULL DEFAULT '',
  tags        text[] NOT NULL DEFAULT '{}',
  description text NOT NULL DEFAULT '',
  open        boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS job_applications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id     uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message    text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, user_id)
);

/* ---------------- Polls & Q&A ---------------- */

CREATE TABLE IF NOT EXISTS polls (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question   text NOT NULL,
  ends_at    timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS poll_options (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id  uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  label    text NOT NULL,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS poll_votes (
  poll_id    uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_id  uuid NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, user_id)
);

CREATE TABLE IF NOT EXISTS questions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text        text NOT NULL,
  answer      text,
  answered_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS question_upvotes (
  question_id uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, user_id)
);

/* ---------------- Trust & verification ---------------- */

CREATE TABLE IF NOT EXISTS user_trust (
  user_id        uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  level          text NOT NULL DEFAULT 'none',   -- none | basic | verified | official
  email_verified boolean NOT NULL DEFAULT false,
  phone_verified boolean NOT NULL DEFAULT false,
  id_verified    boolean NOT NULL DEFAULT false,
  two_factor     boolean NOT NULL DEFAULT false,
  strikes        integer NOT NULL DEFAULT 0,
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verification_requests (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category   text NOT NULL,
  links      text NOT NULL DEFAULT '',
  status     text NOT NULL DEFAULT 'pending',    -- pending | approved | rejected
  created_at timestamptz NOT NULL DEFAULT now()
);

/* ---------------- Badges, XP & levels ---------------- */

CREATE TABLE IF NOT EXISTS badges (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  description text NOT NULL,
  tier        text NOT NULL DEFAULT 'bronze',    -- bronze | silver | gold | legend
  goal        integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS user_badges (
  user_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_id  text NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  progress  integer NOT NULL DEFAULT 0,
  earned_at timestamptz,
  PRIMARY KEY (user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS user_levels (
  user_id     uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  xp          integer NOT NULL DEFAULT 0,
  streak_days integer NOT NULL DEFAULT 0,
  last_active date
);

INSERT INTO badges (id, name, description, tier, goal) VALUES
  ('first-1k',   'First 1k',           'Reach 1,000 followers',            'silver', 1000),
  ('daily',      'Daily Driver',       'Post 30 days in a row',            'bronze', 30),
  ('go-live',    'Go Live',            'Stream 10 live sessions',          'gold',   10),
  ('builder',    'Community Builder',  'Grow a Kliq to 500 members',       'gold',   500),
  ('top-earner', 'Top Earner',         'Earn $1,000 from supporters',      'legend', 1000),
  ('helpful',    'Helpful',            'Answer 25 questions',              'bronze', 25)
ON CONFLICT (id) DO NOTHING;

/* ---------------- News & announcements ---------------- */

CREATE TABLE IF NOT EXISTS announcements (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        text NOT NULL,
  body         text NOT NULL,
  category     text NOT NULL DEFAULT 'Product',
  cover_url    text,
  pinned       boolean NOT NULL DEFAULT false,
  published_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS announcement_reads (
  announcement_id uuid NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  read_at         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (announcement_id, user_id)
);
