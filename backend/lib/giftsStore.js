/**
 * Live gifts + virtual coin wallet (Mongo ledger).
 * Free daily cheers keep the product usable without Stripe; paid packs when STRIPE_SECRET_KEY is set.
 */
const crypto = require('crypto');
const mongo = require('../db/mongo');

const GIFT_CATALOG = [
  { id: 'rose', name: 'Rose', emoji: '🌹', coins: 1 },
  { id: 'heart', name: 'Heart', emoji: '❤️', coins: 5 },
  { id: 'fire', name: 'Fire', emoji: '🔥', coins: 10 },
  { id: 'diamond', name: 'Diamond', emoji: '💎', coins: 50 },
  { id: 'crown', name: 'Crown', emoji: '👑', coins: 100 },
  { id: 'rocket', name: 'Rocket', emoji: '🚀', coins: 200 },
];

const DAILY_CHEER_COINS = Number(process.env.DAILY_CHEER_COINS) || 50;
const SIGNUP_BONUS_COINS = Number(process.env.SIGNUP_BONUS_COINS) || 100;

function catalog() {
  return GIFT_CATALOG.map((g) => ({ ...g }));
}

function findGift(giftId) {
  return GIFT_CATALOG.find((g) => g.id === giftId) || null;
}

async function getWallet(userId) {
  const col = await mongo.getCollection('wallets');
  if (!col) {
    return { userId, balance: DAILY_CHEER_COINS, storage: 'memory' };
  }
  let wallet = await col.findOne({ user_id: userId });
  if (!wallet) {
    wallet = {
      user_id: userId,
      balance: SIGNUP_BONUS_COINS,
      last_cheer_claim: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    await col.insertOne(wallet);
    await appendLedger({
      userId,
      type: 'signup_bonus',
      amount: SIGNUP_BONUS_COINS,
      meta: { reason: 'welcome_bonus' },
    });
  }
  return {
    userId,
    balance: Number(wallet.balance) || 0,
    lastCheerClaim: wallet.last_cheer_claim || null,
    storage: 'mongo',
  };
}

async function appendLedger({ userId, type, amount, meta = {} }) {
  const col = await mongo.getCollection('wallet_ledger');
  if (!col) return;
  await col.insertOne({
    id: crypto.randomUUID(),
    user_id: userId,
    type,
    amount,
    meta,
    created_at: new Date().toISOString(),
  });
}

async function adjustBalance(userId, delta, type, meta = {}) {
  const col = await mongo.getCollection('wallets');
  if (!col) {
    const err = new Error('Wallet storage unavailable');
    err.status = 503;
    throw err;
  }
  const wallet = await getWallet(userId);
  const next = wallet.balance + delta;
  if (next < 0) {
    const err = new Error('Insufficient coins');
    err.status = 400;
    throw err;
  }
  await col.updateOne(
    { user_id: userId },
    { $set: { balance: next, updated_at: new Date().toISOString() } },
  );
  await appendLedger({ userId, type, amount: delta, meta });
  return next;
}

async function claimDailyCheers(userId) {
  const col = await mongo.getCollection('wallets');
  const wallet = await getWallet(userId);
  const today = new Date().toISOString().slice(0, 10);
  const last = wallet.lastCheerClaim ? String(wallet.lastCheerClaim).slice(0, 10) : null;
  if (last === today) {
    return { claimed: false, balance: wallet.balance, message: 'Daily cheers already claimed today.' };
  }
  if (!col) {
    return { claimed: true, balance: wallet.balance + DAILY_CHEER_COINS, coins: DAILY_CHEER_COINS };
  }
  await col.updateOne(
    { user_id: userId },
    {
      $set: {
        last_cheer_claim: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      $inc: { balance: DAILY_CHEER_COINS },
    },
  );
  await appendLedger({
    userId,
    type: 'daily_cheer',
    amount: DAILY_CHEER_COINS,
    meta: { day: today },
  });
  const updated = await getWallet(userId);
  return { claimed: true, balance: updated.balance, coins: DAILY_CHEER_COINS };
}

/**
 * Send a gift from sender to recipient (live channel optional).
 */
async function sendGift({ sender, recipient, giftId, channel = '' }) {
  const gift = findGift(giftId);
  if (!gift) {
    const err = new Error('Unknown gift');
    err.status = 400;
    throw err;
  }
  if (!recipient?.id || recipient.id === sender.id) {
    const err = new Error('Invalid gift recipient');
    err.status = 400;
    throw err;
  }

  await adjustBalance(sender.id, -gift.coins, 'gift_send', {
    giftId: gift.id,
    to: recipient.id,
  });

  // Credit creator share to recipient wallet (platform keeps remainder conceptually)
  const share = Math.max(
    1,
    Math.floor((gift.coins * (Number(process.env.CREATOR_GIFT_SHARE_PERCENT) || 70)) / 100),
  );
  await adjustBalance(recipient.id, share, 'gift_receive', {
    giftId: gift.id,
    from: sender.id,
    gross: gift.coins,
  });

  const doc = {
    id: crypto.randomUUID(),
    gift_id: gift.id,
    emoji: gift.emoji,
    name: gift.name,
    coins: gift.coins,
    creator_share: share,
    from_user_id: sender.id,
    from_username: String(sender.username || '').toLowerCase(),
    to_user_id: recipient.id,
    to_username: String(recipient.username || '').toLowerCase(),
    channel: String(channel || '').slice(0, 120),
    created_at: new Date().toISOString(),
  };

  const giftsCol = await mongo.getCollection('gifts');
  if (giftsCol) await giftsCol.insertOne(doc);

  return {
    gift: {
      id: doc.id,
      giftId: gift.id,
      emoji: gift.emoji,
      name: gift.name,
      coins: gift.coins,
      fromUsername: doc.from_username,
      toUsername: doc.to_username,
      channel: doc.channel,
      created_at: doc.created_at,
    },
  };
}

async function listRecentGiftsForChannel(channel, limit = 30) {
  const ch = String(channel || '').slice(0, 120);
  if (!ch) return [];
  const giftsCol = await mongo.getCollection('gifts');
  if (!giftsCol) return [];
  const rows = await giftsCol
    .find({ channel: ch })
    .sort({ created_at: -1 })
    .limit(Math.min(limit, 50))
    .toArray();
  return rows.map((g) => ({
    id: g.id,
    giftId: g.gift_id,
    emoji: g.emoji,
    name: g.name,
    coins: g.coins,
    fromUsername: g.from_username,
    toUsername: g.to_username,
    created_at: g.created_at,
  }));
}

async function ensureGiftIndexes() {
  const gifts = await mongo.getCollection('gifts');
  if (gifts) {
    await gifts.createIndex({ to_user_id: 1, created_at: -1 }, { name: 'gifts_to_created' });
    await gifts.createIndex({ channel: 1, created_at: -1 }, { name: 'gifts_channel_created' });
    await gifts.createIndex({ id: 1 }, { name: 'gifts_id', unique: true, sparse: true });
  }
  const wallets = await mongo.getCollection('wallets');
  if (wallets) {
    await wallets.createIndex({ user_id: 1 }, { name: 'wallets_user', unique: true });
  }
  const ledger = await mongo.getCollection('wallet_ledger');
  if (ledger) {
    await ledger.createIndex({ user_id: 1, created_at: -1 }, { name: 'ledger_user_created' });
  }
}

async function creditCoins(userId, amount, type = 'purchase', meta = {}) {
  const n = Math.floor(Number(amount) || 0);
  if (n <= 0) {
    const err = new Error('Invalid credit amount');
    err.status = 400;
    throw err;
  }
  return adjustBalance(userId, n, type, meta);
}

module.exports = {
  catalog,
  findGift,
  getWallet,
  claimDailyCheers,
  sendGift,
  listRecentGiftsForChannel,
  ensureGiftIndexes,
  creditCoins,
  GIFT_CATALOG,
};
