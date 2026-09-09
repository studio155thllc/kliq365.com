-- Kliq365 — badge rows referenced by server/lib/badges.js EVENT_MAP.
-- Idempotent: re-running only refreshes names/goals.

INSERT INTO badges (id, name, description, tier, goal) VALUES
  ('creator',          'Creator',           'Publish 50 posts or videos',        'silver', 50),
  ('conversationalist','Conversationalist', 'Leave 100 comments',                'bronze', 100),
  ('broadcaster',      'Broadcaster',       'Go live 25 times',                  'gold',   25),
  ('popular',          'Popular',           'Gain 500 followers',                'silver', 500),
  ('earner',           'Earner',            'Receive 100 supporter payments',    'gold',   100),
  ('host',             'Host',              'Host 10 events',                    'gold',   10),
  ('joiner',           'Joiner',            'Join 10 Kliqs',                     'bronze', 10)
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      tier = EXCLUDED.tier,
      goal = EXCLUDED.goal;
