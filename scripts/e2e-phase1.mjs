/**
 * Phase 1 backend E2E — exercises every ported KliqApp endpoint plus validation
 * (400/401/403/404) against a running backend (default http://localhost:3001).
 *
 * Usage: node scripts/e2e-phase1.mjs
 * Requires the seeded demo users (studio155th@gmail.com / dev@kliq365.com,
 * password Kliq365!). Exits non-zero if any assertion fails.
 */
const BASE = process.env.BASE_URL || 'http://localhost:3001';

let pass = 0;
let fail = 0;
const failures = [];

function ok(cond, label) {
  if (cond) {
    pass += 1;
    console.log(`  ✓ ${label}`);
  } else {
    fail += 1;
    failures.push(label);
    console.log(`  ✗ ${label}`);
  }
}

async function req(method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, body: json };
}

async function login(email) {
  const r = await req('POST', '/api/auth/login', { body: { email, password: 'Kliq365!' } });
  if (r.status !== 200 || !r.body?.token) throw new Error(`login failed for ${email}: ${r.status} ${JSON.stringify(r.body)}`);
  return { token: r.body.token, user: r.body.user };
}

function section(name) {
  console.log(`\n=== ${name} ===`);
}

const run = async () => {
  const u1 = await login('studio155th@gmail.com');
  const u2 = await login('dev@kliq365.com');
  console.log(`Logged in u1=${u1.user.username} (${u1.user.id}), u2=${u2.user.username} (${u2.user.id})`);

  /* ---------------- Monetization ---------------- */
  section('Monetization / Earn');
  {
    const earn = await req('GET', '/api/monetization/earnings', { token: u1.token });
    ok(earn.status === 200, 'GET /monetization/earnings → 200');
    const keys = ['balanceCents', 'monthCents', 'monthChangePct', 'tipsCents', 'subsCents', 'salesCents', 'payoutDate', 'supporters', 'payouts'];
    ok(keys.every((k) => k in (earn.body || {})), 'earnings has KliqEarnings shape');
    ok(Array.isArray(earn.body.supporters) && Array.isArray(earn.body.payouts), 'earnings supporters/payouts arrays');

    ok((await req('GET', '/api/monetization/earnings')).status === 401, 'earnings without auth → 401');

    // Seed a tier via the existing /api/creator/tiers route so we can subscribe.
    const created = await req('POST', '/api/creator/tiers', {
      token: u1.token,
      body: { name: 'Inner Kliq', price_cents: 999, perks: ['Weekly Q&A', 'Behind the scenes'] },
    });
    ok(created.status === 201 && created.body?.id, 'seed tier via /api/creator/tiers → 201');
    const tierId = created.body.id;

    const tiers = await req('GET', '/api/monetization/tiers', { token: u1.token });
    ok(tiers.status === 200 && Array.isArray(tiers.body), 'GET /monetization/tiers → 200 array');
    const t = tiers.body.find((x) => x.id === tierId);
    ok(t && t.name === 'Inner Kliq' && t.priceCents === 999 && Array.isArray(t.perks), 'tier has KliqTier shape');
    ok(t && typeof t.subscribed === 'boolean' && typeof t.subscribers === 'number', 'tier subscribed/subscribers flags');

    const sub = await req('POST', `/api/monetization/tiers/${tierId}/subscribe`, { token: u2.token });
    ok(sub.status === 200 && sub.body.subscribed === true && sub.body.subscribers === 1, 'subscribe → subscribed=true subscribers=1');
    const subOff = await req('POST', `/api/monetization/tiers/${tierId}/subscribe`, { token: u2.token });
    ok(subOff.status === 200 && subOff.body.subscribed === false, 'subscribe toggle → subscribed=false');
    // Re-subscribe so earnings show active-sub revenue.
    await req('POST', `/api/monetization/tiers/${tierId}/subscribe`, { token: u2.token });

    ok((await req('POST', '/api/monetization/tiers/does-not-exist/subscribe', { token: u1.token })).status === 404, 'subscribe unknown tier → 404');

    const tiersByName = await req('GET', `/api/monetization/tiers?username=${u1.user.username}`, { token: u2.token });
    ok(tiersByName.status === 200 && tiersByName.body.some((x) => x.id === tierId && x.subscribed === true), 'tiers?username= shows subscribed for u2');
    ok((await req('GET', '/api/monetization/tiers?username=nope_nobody', { token: u1.token })).status === 404, 'tiers?username=unknown → 404');

    const tip = await req('POST', '/api/monetization/tip', { token: u2.token, body: { username: u1.user.username, amountCents: 750, note: 'great work' } });
    ok(tip.status === 200 && tip.body.ok === true, 'tip → { ok: true }');
    ok((await req('POST', '/api/monetization/tip', { token: u2.token, body: { username: u1.user.username, amountCents: 0 } })).status === 400, 'tip amount 0 → 400');
    ok((await req('POST', '/api/monetization/tip', { token: u2.token, body: { amountCents: 500 } })).status === 400, 'tip missing username → 400');
    ok((await req('POST', '/api/monetization/tip', { token: u2.token, body: { username: 'nope_nobody', amountCents: 500 } })).status === 404, 'tip unknown creator → 404');

    const earn2 = await req('GET', '/api/monetization/earnings', { token: u1.token });
    ok(earn2.body.tipsCents >= 750, 'earnings tipsCents reflects tip');
    ok(earn2.body.subsCents >= 999, 'earnings subsCents reflects active subscription');
    ok(earn2.body.balanceCents > 0, 'earnings balanceCents > 0');
    ok(earn2.body.supporters.some((s) => s.user.username === u2.user.username), 'earnings supporters includes tipper/subscriber');

    const payout = await req('POST', '/api/monetization/payout', { token: u1.token });
    ok(payout.status === 200 && payout.body.ok === true && payout.body.amountCents > 0, 'payout → { ok:true, amountCents>0 }');
    ok((await req('POST', '/api/monetization/payout', { token: u1.token })).status === 400, 'payout with no balance → 400');
  }

  /* ---------------- KliqTube ---------------- */
  section('KliqTube');
  let videoId;
  {
    ok((await req('POST', '/api/videos/upload-url', { body: { title: 'x' } })).status === 401, 'upload-url without auth → 401');
    const ticket = await req('POST', '/api/videos/upload-url', { token: u1.token, body: { title: 'My First Kliq', description: 'hello world clip', visibility: 'public' } });
    ok(ticket.status === 200 && ticket.body.videoId, 'upload-url → 200 with videoId');
    ok(ticket.body.uploadUrl === '', 'upload-url uploadUrl is "" when Mux unset');
    videoId = ticket.body.videoId;
    ok((await req('POST', '/api/videos/upload-url', { token: u1.token, body: { description: 'no title' } })).status === 400, 'upload-url without title → 400');

    ok((await req('POST', `/api/videos/${videoId}/finalize`, { token: u2.token })).status === 403, 'finalize by non-owner → 403');
    ok((await req('POST', '/api/videos/does-not-exist/finalize', { token: u1.token })).status === 404, 'finalize unknown → 404');
    const fin = await req('POST', `/api/videos/${videoId}/finalize`, { token: u1.token });
    ok(fin.status === 200 && fin.body.status === 'ready', 'finalize → 200 status ready (dev fallback)');
    const vkeys = ['id', 'author', 'title', 'description', 'durationSeconds', 'viewsCount', 'likesCount', 'commentsCount', 'createdAt', 'likedByMe', 'status', 'visibility'];
    ok(vkeys.every((k) => k in fin.body), 'finalize returns KliqVideo shape');
    ok(fin.body.author && fin.body.author.username === u1.user.username, 'video author is the uploader');

    const list = await req('GET', '/api/videos', { token: u1.token });
    ok(list.status === 200 && list.body.some((v) => v.id === videoId), 'GET /videos includes ready public video');
    ok((await req('GET', `/api/videos?channel=${u1.user.username}`, { token: u1.token })).body.some((v) => v.id === videoId), 'GET /videos?channel= filters by uploader');
    ok((await req('GET', '/api/videos?q=First', { token: u1.token })).body.some((v) => v.id === videoId), 'GET /videos?q= searches title');
    ok((await req('GET', '/api/videos?q=zzznotarealterm', { token: u1.token })).body.length === 0, 'GET /videos?q= no match → empty');

    const single = await req('GET', `/api/videos/${videoId}`, { token: u1.token });
    ok(single.status === 200 && single.body.id === videoId, 'GET /videos/:id → 200');
    ok((await req('GET', '/api/videos/does-not-exist', { token: u1.token })).status === 404, 'GET /videos/:id unknown → 404');

    const like = await req('POST', `/api/videos/${videoId}/like`, { token: u2.token });
    ok(like.status === 200 && like.body.likedByMe === true && like.body.likesCount === 1, 'like → likedByMe true, count 1');
    const unlike = await req('POST', `/api/videos/${videoId}/like`, { token: u2.token });
    ok(unlike.body.likedByMe === false && unlike.body.likesCount === 0, 'like toggle → likedByMe false, count 0');
    ok((await req('POST', '/api/videos/does-not-exist/like', { token: u2.token })).status === 404, 'like unknown video → 404');

    const view = await req('POST', `/api/videos/${videoId}/view`, { token: u2.token });
    ok(view.status === 200 && view.body.ok === true, 'view → { ok: true }');
    ok((await req('GET', `/api/videos/${videoId}`, { token: u1.token })).body.viewsCount === 1, 'view increments viewsCount');

    const comment = await req('POST', `/api/videos/${videoId}/comments`, { token: u2.token, body: { text: 'Nice clip!' } });
    ok(comment.status === 201 && comment.body.text === 'Nice clip!' && comment.body.author.username === u2.user.username, 'add video comment → 201 KliqVideoComment');
    const comments = await req('GET', `/api/videos/${videoId}/comments`, { token: u1.token });
    ok(comments.status === 200 && comments.body.length === 1, 'GET video comments → list');
    ok((await req('POST', `/api/videos/${videoId}/comments`, { token: u2.token, body: { text: '' } })).status === 400, 'empty comment → 400');
    ok((await req('POST', '/api/videos/does-not-exist/comments', { token: u2.token, body: { text: 'hi' } })).status === 404, 'comment unknown video → 404');

    const chan = await req('GET', `/api/channels/${u1.user.username}`, { token: u2.token });
    ok(chan.status === 200 && chan.body.username === u1.user.username, 'GET /channels/:username → 200 KliqChannel');
    ok(chan.body.videosCount === 1 && typeof chan.body.subscribersCount === 'number' && chan.body.subscribed === false, 'channel counts + subscribed flag');
    const csub = await req('POST', `/api/channels/${u1.user.username}/subscribe`, { token: u2.token });
    ok(csub.status === 200 && csub.body.subscribed === true && csub.body.subscribersCount === 1, 'subscribe channel → subscribed true, count 1');
    ok((await req('POST', `/api/channels/${u1.user.username}/subscribe`, { token: u1.token })).status === 400, 'subscribe own channel → 400');
    ok((await req('GET', '/api/channels/nope_nobody', { token: u2.token })).status === 404, 'GET unknown channel → 404');
  }

  /* ---------------- Dating ---------------- */
  section('Dating');
  {
    ok((await req('GET', '/api/dating/deck')).status === 401, 'deck without auth → 401');
    ok((await req('GET', '/api/dating/profile', { token: u2.token })).body === null, 'GET profile before create → null');

    const p1 = await req('PUT', '/api/dating/profile', { token: u1.token, body: { age: 29, location: 'Harlem, NY', bio: 'Building Kliq365 in public.', interests: ['Art', 'Music', 'Coffee'], lookingFor: 'Long-term', prefs: { minAge: 21, maxAge: 40, maxDistanceMiles: 30, showMe: 'everyone' }, photos: ['https://example.com/a.jpg'] } });
    ok(p1.status === 200 && p1.body.age === 29 && p1.body.user.username === u1.user.username, 'PUT profile u1 → 200 KliqDatingProfile');
    const p2 = await req('PUT', '/api/dating/profile', { token: u2.token, body: { age: 31, location: 'Brooklyn, NY', bio: 'Runner and producer.', interests: ['Music', 'Running', 'Coffee'], lookingFor: 'Something real', prefs: { minAge: 21, maxAge: 45, maxDistanceMiles: 50, showMe: 'everyone' } } });
    ok(p2.status === 200 && p2.body.age === 31, 'PUT profile u2 → 200');
    ok((await req('PUT', '/api/dating/profile', { token: u1.token, body: { age: 16, location: 'x', bio: 'y' } })).status === 400, 'PUT profile age<18 → 400');
    ok((await req('PUT', '/api/dating/profile', { token: u1.token, body: { age: 25, bio: 'y' } })).status === 400, 'PUT profile missing location → 400');

    ok((await req('GET', '/api/dating/profile', { token: u1.token })).body.age === 29, 'GET profile → my profile');
    const prefs = await req('GET', '/api/dating/prefs', { token: u1.token });
    ok(prefs.status === 200 && prefs.body.minAge === 21 && prefs.body.showMe === 'everyone', 'GET prefs → saved prefs');
    const prefsPut = await req('PUT', '/api/dating/prefs', { token: u1.token, body: { minAge: 25, maxAge: 38, maxDistanceMiles: 20, showMe: 'women' } });
    ok(prefsPut.status === 200 && prefsPut.body.maxAge === 38 && prefsPut.body.showMe === 'women', 'PUT prefs → updated');
    // Restore a broad range so u2 stays in u1's deck.
    await req('PUT', '/api/dating/prefs', { token: u1.token, body: { minAge: 21, maxAge: 45, maxDistanceMiles: 50, showMe: 'everyone' } });

    const deck = await req('GET', '/api/dating/deck', { token: u1.token });
    ok(deck.status === 200 && deck.body.some((c) => c.user.id === u2.user.id), 'deck includes the other real profile');
    const cand = deck.body.find((c) => c.user.id === u2.user.id);
    ok(cand && typeof cand.compatibilityPct === 'number', 'deck candidate has compatibilityPct (shared interests)');

    ok((await req('POST', '/api/dating/swipe', { token: u1.token, body: { userId: u2.user.id, direction: 'sideways' } })).status === 400, 'swipe bad direction → 400');
    ok((await req('POST', '/api/dating/swipe', { token: u1.token, body: { direction: 'like' } })).status === 400, 'swipe missing userId → 400');

    const s1 = await req('POST', '/api/dating/swipe', { token: u1.token, body: { userId: u2.user.id, direction: 'like' } });
    ok(s1.status === 200 && s1.body.direction === 'like' && !s1.body.match, 'swipe like (not yet mutual) → no match');
    const s2 = await req('POST', '/api/dating/swipe', { token: u2.token, body: { userId: u1.user.id, direction: 'like' } });
    ok(s2.status === 200 && s2.body.match && s2.body.match.user.id === u1.user.id, 'mutual like → returns match');
    const matchId = s2.body.match.id;

    const matches = await req('GET', '/api/dating/matches', { token: u1.token });
    ok(matches.status === 200 && matches.body.some((m) => m.id === matchId), 'GET matches includes the new match');

    ok((await req('GET', '/api/dating/matches/does-not-exist/messages', { token: u1.token })).status === 404, 'match messages unknown → 404');
    const send = await req('POST', `/api/dating/matches/${matchId}/messages`, { token: u1.token, body: { text: 'Hey there!' } });
    ok(send.status === 201 && send.body.mine === true && send.body.text === 'Hey there!', 'send match message → 201, mine true');
    ok((await req('POST', `/api/dating/matches/${matchId}/messages`, { token: u1.token, body: { text: '' } })).status === 400, 'empty match message → 400');
    const msgs = await req('GET', `/api/dating/matches/${matchId}/messages`, { token: u2.token });
    ok(msgs.status === 200 && msgs.body.length === 1 && msgs.body[0].mine === false, 'GET match messages (other user) → mine false');
    ok((await req('POST', '/api/dating/matches/does-not-exist/messages', { token: u1.token, body: { text: 'hi' } })).status === 404, 'send to unknown match → 404');
  }

  /* ---------------- Radio ---------------- */
  section('Radio (directory starts empty; no create endpoint in Phase 1)');
  {
    ok((await req('GET', '/api/radio/stations')).status === 401, 'stations without auth → 401');
    const stations = await req('GET', '/api/radio/stations', { token: u1.token });
    ok(stations.status === 200 && Array.isArray(stations.body), 'GET /radio/stations → 200 array (empty until stations exist)');
    ok((await req('GET', '/api/radio/stations?genre=Lo-Fi', { token: u1.token })).status === 200, 'GET /radio/stations?genre= → 200');
    ok((await req('GET', '/api/radio/stations/no-such-station', { token: u1.token })).status === 404, 'GET /radio/stations/:slug unknown → 404');
    ok((await req('POST', '/api/radio/stations/no-such-station/follow', { token: u1.token })).status === 404, 'follow unknown station → 404');
    ok((await req('POST', '/api/radio/stations/no-such-station/listen', { token: u1.token })).status === 404, 'listen unknown station → 404');

    // Success paths only run when a station directory exists (there is no create
    // endpoint in Phase 1). Enabled by launching the backend with SEED_DEV_RADIO=1.
    if (stations.body.length > 0) {
      const slug = stations.body[0].slug;
      const skeys = ['id', 'slug', 'name', 'description', 'genre', 'coverUrl', 'listeners', 'isLive', 'following'];
      ok(skeys.every((k) => k in stations.body[0]), 'station has KliqStation shape');
      const one = await req('GET', `/api/radio/stations/${slug}`, { token: u1.token });
      ok(one.status === 200 && one.body.slug === slug, 'GET /radio/stations/:slug → 200');
      const fol = await req('POST', `/api/radio/stations/${slug}/follow`, { token: u1.token });
      ok(fol.status === 200 && fol.body.following === true, 'follow station → following true');
      const unf = await req('POST', `/api/radio/stations/${slug}/follow`, { token: u1.token });
      ok(unf.body.following === false, 'follow toggle → following false');
      const listen = await req('POST', `/api/radio/stations/${slug}/listen`, { token: u1.token });
      ok(listen.status === 200 && listen.body.listeners >= 1, 'listen heartbeat → { listeners >= 1 }');
    } else {
      console.log('  … radio success paths skipped (no stations; run with SEED_DEV_RADIO=1 to cover them)');
    }
  }

  /* ---------------- Games ---------------- */
  section('Games');
  {
    ok((await req('GET', '/api/games')).status === 401, 'games without auth → 401');
    const games = await req('GET', '/api/games', { token: u1.token });
    ok(games.status === 200 && games.body.length >= 4, 'GET /games → seeded catalog');
    const gkeys = ['id', 'slug', 'title', 'description', 'coverUrl', 'category', 'playersCount'];
    ok(games.body[0] && gkeys.every((k) => k in games.body[0]), 'game has KliqGame shape');
    const arcade = await req('GET', '/api/games?category=Arcade', { token: u1.token });
    ok(arcade.status === 200 && arcade.body.every((g) => g.category === 'Arcade'), 'GET /games?category= filters');

    ok((await req('GET', '/api/games/no-such-game/leaderboard', { token: u1.token })).status === 404, 'leaderboard unknown game → 404');
    ok((await req('GET', '/api/games/pulse/leaderboard', { token: u1.token })).body.length === 0, 'leaderboard empty before scores');

    const sc1 = await req('POST', '/api/games/pulse/scores', { token: u1.token, body: { score: 1000 } });
    ok(sc1.status === 200 && sc1.body.best === 1000, 'submit score → best 1000');
    const sc2 = await req('POST', '/api/games/pulse/scores', { token: u1.token, body: { score: 500 } });
    ok(sc2.body.best === 1000, 'lower score keeps best 1000');
    ok((await req('POST', '/api/games/pulse/scores', { token: u1.token, body: { score: -5 } })).status === 400, 'negative score → 400');
    ok((await req('POST', '/api/games/no-such-game/scores', { token: u1.token, body: { score: 10 } })).status === 404, 'score unknown game → 404');

    const lb = await req('GET', '/api/games/pulse/leaderboard', { token: u1.token });
    ok(lb.body.some((e) => e.me === true && e.score === 1000 && e.rank === 1), 'leaderboard shows me at rank 1');

    ok((await req('POST', '/api/games/pulse/challenges', { token: u1.token, body: {} })).status === 400, 'challenge missing username → 400');
    ok((await req('POST', '/api/games/pulse/challenges', { token: u1.token, body: { username: 'nope_nobody' } })).status === 404, 'challenge unknown user → 404');
    ok((await req('POST', '/api/games/pulse/challenges', { token: u1.token, body: { username: u1.user.username } })).status === 400, 'challenge self → 400');
    ok((await req('POST', '/api/games/no-such-game/challenges', { token: u1.token, body: { username: u2.user.username } })).status === 404, 'challenge unknown game → 404');

    const ch = await req('POST', '/api/games/pulse/challenges', { token: u1.token, body: { username: u2.user.username } });
    ok(ch.status === 201 && ch.body.status === 'pending' && ch.body.to.username === u2.user.username, 'send challenge → 201 pending KliqChallenge');
    const challengeId = ch.body.id;

    ok((await req('GET', '/api/games/challenges', { token: u1.token })).body.some((c) => c.id === challengeId), 'GET challenges (from user) includes it');
    ok((await req('GET', '/api/games/challenges', { token: u2.token })).body.some((c) => c.id === challengeId), 'GET challenges (to user) includes it');

    ok((await req('POST', `/api/games/challenges/${challengeId}/respond`, { token: u1.token, body: { accept: true } })).status === 404, 'respond by non-recipient → 404');
    const respond = await req('POST', `/api/games/challenges/${challengeId}/respond`, { token: u2.token, body: { accept: true } });
    ok(respond.status === 200 && respond.body.status === 'accepted', 'recipient accepts → accepted');
    ok((await req('POST', `/api/games/challenges/${challengeId}/respond`, { token: u2.token, body: { accept: false } })).status === 404, 'respond again → 404 (already answered)');
    ok((await req('POST', '/api/games/challenges/does-not-exist/respond', { token: u2.token, body: { accept: true } })).status === 404, 'respond unknown challenge → 404');
  }

  console.log(`\n──────────────────────────────`);
  console.log(`PASS: ${pass}   FAIL: ${fail}`);
  if (fail) {
    console.log('Failed assertions:');
    for (const f of failures) console.log(`  - ${f}`);
    process.exit(1);
  }
  console.log('ALL PHASE 1 E2E CHECKS PASSED ✅');
};

run().catch((err) => {
  console.error('E2E run crashed:', err);
  process.exit(1);
});
