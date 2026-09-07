/**
 * Creator Studio analytics + light CRM (top fans) from Mongo posts/follows/gifts.
 */
const mongo = require('../db/mongo');

async function getCreatorAnalytics(user) {
  const userId = user.id;
  const username = String(user.username || '').toLowerCase();
  const postsCol = await mongo.getCollection('posts');
  const followsCol = await mongo.getCollection('follows');
  const giftsCol = await mongo.getCollection('gifts');

  let posts = [];
  if (postsCol) {
    posts = await postsCol
      .find({
        $or: [{ author_id: userId }, { author_username: username }],
      })
      .sort({ created_at: -1 })
      .limit(200)
      .toArray();
  }

  const totalPosts = posts.length;
  const totalLikes = posts.reduce((n, p) => n + (Number(p.likes) || 0), 0);
  const totalComments = posts.reduce((n, p) => n + (Number(p.comments) || 0), 0);
  const totalViews = posts.reduce(
    (n, p) => n + (Number(p.views) || Number(p.view_count) || 0),
    0,
  );

  const topPosts = [...posts]
    .sort((a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0))
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      content: String(p.content || p.caption || '').slice(0, 120),
      likes: Number(p.likes) || 0,
      comments: Number(p.comments) || 0,
      created_at: p.created_at,
      media: p.media || null,
    }));

  let followers = Number(user.followers) || 0;
  let following = Number(user.following) || 0;
  if (followsCol) {
    followers = await followsCol.countDocuments({ followee_username: username });
    following = await followsCol.countDocuments({ follower_id: userId });
  }

  let giftsReceived = 0;
  let giftCoins = 0;
  if (giftsCol) {
    const giftRows = await giftsCol.find({ to_user_id: userId }).limit(500).toArray();
    giftsReceived = giftRows.length;
    giftCoins = giftRows.reduce((n, g) => n + (Number(g.coins) || 0), 0);
  }

  return {
    overview: {
      totalPosts,
      totalLikes,
      totalComments,
      totalViews,
      followers,
      following,
      giftsReceived,
      giftCoins,
      engagementRate:
        followers > 0
          ? Math.round(((totalLikes + totalComments) / Math.max(followers, 1)) * 1000) / 10
          : 0,
    },
    topPosts,
    generatedAt: new Date().toISOString(),
  };
}

async function getCreatorAudience(user) {
  const username = String(user.username || '').toLowerCase();
  const followsCol = await mongo.getCollection('follows');
  const usersCol = await mongo.getCollection('users');
  const fans = [];

  if (followsCol && usersCol) {
    const rows = await followsCol
      .find({ followee_username: username })
      .sort({ created_at: -1 })
      .limit(50)
      .toArray();
    for (const row of rows) {
      const fan =
        (row.follower_id && (await usersCol.findOne({ id: row.follower_id }))) || null;
      if (!fan) continue;
      fans.push({
        id: fan.id,
        username: fan.username,
        name: fan.name || fan.full_name || fan.username,
        avatar: fan.avatar || '',
        followedAt: row.created_at || null,
        score: 10,
        reason: 'follower',
      });
    }
  }

  return {
    followers: fans.length,
    recentFollowers: fans.slice(0, 20),
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Light CRM: top fans ranked by gifts + follow relationship.
 */
async function getCreatorCrm(user) {
  const userId = user.id;
  const username = String(user.username || '').toLowerCase();
  const giftsCol = await mongo.getCollection('gifts');
  const followsCol = await mongo.getCollection('follows');
  const usersCol = await mongo.getCollection('users');

  /** @type {Map<string, object>} */
  const byFan = new Map();

  if (giftsCol) {
    const gifts = await giftsCol
      .find({ to_user_id: userId })
      .sort({ created_at: -1 })
      .limit(1000)
      .toArray();
    for (const g of gifts) {
      const fid = g.from_user_id;
      if (!fid) continue;
      const cur = byFan.get(fid) || {
        userId: fid,
        gifts: 0,
        coins: 0,
        lastGiftAt: null,
        isFollower: false,
      };
      cur.gifts += 1;
      cur.coins += Number(g.coins) || 0;
      if (!cur.lastGiftAt) cur.lastGiftAt = g.created_at;
      byFan.set(fid, cur);
    }
  }

  if (followsCol) {
    const rows = await followsCol.find({ followee_username: username }).limit(200).toArray();
    for (const row of rows) {
      const fid = row.follower_id;
      if (!fid) continue;
      const cur = byFan.get(fid) || {
        userId: fid,
        gifts: 0,
        coins: 0,
        lastGiftAt: null,
        isFollower: false,
      };
      cur.isFollower = true;
      byFan.set(fid, cur);
    }
  }

  const ranked = [...byFan.values()]
    .map((f) => ({
      ...f,
      score: f.coins * 3 + f.gifts * 5 + (f.isFollower ? 10 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);

  const topFans = [];
  for (const f of ranked) {
    let profile = null;
    if (usersCol) profile = await usersCol.findOne({ id: f.userId });
    topFans.push({
      id: f.userId,
      username: profile?.username || null,
      name: profile?.name || profile?.full_name || profile?.username || 'Fan',
      avatar: profile?.avatar || '',
      gifts: f.gifts,
      coins: f.coins,
      isFollower: f.isFollower,
      score: f.score,
      lastGiftAt: f.lastGiftAt,
      tier: f.score >= 100 ? 'top_fan' : f.score >= 30 ? 'supporter' : 'community',
    });
  }

  return { topFans, generatedAt: new Date().toISOString() };
}

async function getCreatorRevenue(user) {
  const giftsCol = await mongo.getCollection('gifts');
  let giftsReceived = 0;
  let giftCoins = 0;
  const recent = [];
  if (giftsCol) {
    const rows = await giftsCol
      .find({ to_user_id: user.id })
      .sort({ created_at: -1 })
      .limit(50)
      .toArray();
    giftsReceived = await giftsCol.countDocuments({ to_user_id: user.id });
    giftCoins = rows.reduce((n, g) => n + (Number(g.coins) || 0), 0);
    // Full history coin sum
    const all = await giftsCol.find({ to_user_id: user.id }).project({ coins: 1 }).toArray();
    giftCoins = all.reduce((n, g) => n + (Number(g.coins) || 0), 0);
    for (const g of rows.slice(0, 20)) {
      recent.push({
        id: g.id,
        giftId: g.gift_id,
        emoji: g.emoji,
        coins: g.coins,
        fromUsername: g.from_username,
        channel: g.channel,
        created_at: g.created_at,
      });
    }
  }

  // Rough USD estimate — platform sets COIN_USD_CENTS (default 1¢ per coin)
  const centsPerCoin = Number(process.env.COIN_USD_CENTS) || 1;
  const estimatedUsd = Math.round((giftCoins * centsPerCoin) / 100 * 100) / 100;

  return {
    giftsReceived,
    giftCoins,
    estimatedUsd,
    creatorSharePercent: Number(process.env.CREATOR_GIFT_SHARE_PERCENT) || 70,
    estimatedCreatorUsd:
      Math.round(estimatedUsd * ((Number(process.env.CREATOR_GIFT_SHARE_PERCENT) || 70) / 100) * 100) /
      100,
    recent,
    payoutsEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
    note: process.env.STRIPE_SECRET_KEY
      ? 'Stripe configured — coin purchases enabled. Payouts use Connect when activated.'
      : 'Live gifts and cheers are live. Connect Stripe (STRIPE_SECRET_KEY) for paid coin packs and payouts.',
    generatedAt: new Date().toISOString(),
  };
}

module.exports = {
  getCreatorAnalytics,
  getCreatorAudience,
  getCreatorCrm,
  getCreatorRevenue,
};
