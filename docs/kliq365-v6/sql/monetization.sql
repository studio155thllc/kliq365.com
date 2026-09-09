-- Kliq365 monetization schema (PostgreSQL / Railway)
-- Run once:  psql "$DATABASE_URL" -f server/sql/monetization.sql

CREATE TABLE IF NOT EXISTS membership_tiers (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  creator_id   TEXT NOT NULL,
  name         TEXT NOT NULL,
  price_cents  INTEGER NOT NULL CHECK (price_cents >= 0),
  perks        TEXT[] NOT NULL DEFAULT '{}',
  popular      BOOLEAN NOT NULL DEFAULT false,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS membership_tiers_creator_idx ON membership_tiers(creator_id);

CREATE TABLE IF NOT EXISTS tier_subscriptions (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tier_id     TEXT NOT NULL REFERENCES membership_tiers(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL,
  active      BOOLEAN NOT NULL DEFAULT true,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at    TIMESTAMPTZ,
  UNIQUE (tier_id, user_id)
);
CREATE INDEX IF NOT EXISTS tier_subscriptions_user_idx ON tier_subscriptions(user_id);

CREATE TABLE IF NOT EXISTS tips (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  from_user_id  TEXT NOT NULL,
  to_user_id    TEXT NOT NULL,
  amount_cents  INTEGER NOT NULL CHECK (amount_cents > 0),
  note          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tips_to_user_idx ON tips(to_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS payouts (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id       TEXT NOT NULL,
  amount_cents  INTEGER NOT NULL CHECK (amount_cents > 0),
  label         TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at       TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS payouts_user_idx ON payouts(user_id, created_at DESC);

-- Optional: shop sales feed the "Shop sales" stat. Skip if you already have orders.
CREATE TABLE IF NOT EXISTS shop_sales (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  seller_id     TEXT NOT NULL,
  buyer_id      TEXT,
  amount_cents  INTEGER NOT NULL CHECK (amount_cents > 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS shop_sales_seller_idx ON shop_sales(seller_id, created_at DESC);
