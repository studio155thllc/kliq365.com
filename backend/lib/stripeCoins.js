/**
 * Stripe Checkout for virtual coin packs.
 * Requires STRIPE_SECRET_KEY. Optional STRIPE_WEBHOOK_SECRET for signed webhooks.
 */
const Stripe = require('stripe');
const giftsStore = require('./giftsStore');
const mongo = require('../db/mongo');

const COIN_PACKS = [
  { id: 'pack_100', name: '100 coins', coins: 100, amountUsdCents: 199 },
  { id: 'pack_500', name: '500 coins', coins: 500, amountUsdCents: 799 },
  { id: 'pack_1200', name: '1,200 coins', coins: 1200, amountUsdCents: 1499 },
  { id: 'pack_5000', name: '5,000 coins', coins: 5000, amountUsdCents: 4999 },
];

function packs() {
  return COIN_PACKS.map((p) => ({ ...p }));
}

function findPack(packId) {
  return COIN_PACKS.find((p) => p.id === packId) || null;
}

function stripeEnabled() {
  return Boolean(process.env.STRIPE_SECRET_KEY && String(process.env.STRIPE_SECRET_KEY).trim());
}

function getStripe() {
  if (!stripeEnabled()) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2024-11-20.acacia',
  });
}

async function createCoinCheckout({ userId, email, packId, successUrl, cancelUrl }) {
  const pack = findPack(packId);
  if (!pack) {
    const err = new Error('Unknown coin pack');
    err.status = 400;
    throw err;
  }
  const stripe = getStripe();
  if (!stripe) {
    const err = new Error('Stripe is not configured (set STRIPE_SECRET_KEY)');
    err.status = 503;
    throw err;
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: email || undefined,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: pack.amountUsdCents,
          product_data: {
            name: `KLIQ365 ${pack.name}`,
            description: `${pack.coins} virtual coins for live gifts`,
          },
        },
      },
    ],
    metadata: {
      kliq_user_id: String(userId),
      coin_pack_id: pack.id,
      coins: String(pack.coins),
    },
    success_url: successUrl,
    cancel_url: cancelUrl,
  });

  return { url: session.url, sessionId: session.id, pack };
}

/**
 * Credit wallet after successful Checkout (idempotent via ledger meta.sessionId).
 */
async function fulfillCheckoutSession(session) {
  const userId = session?.metadata?.kliq_user_id;
  const coins = Number(session?.metadata?.coins) || 0;
  const packId = session?.metadata?.coin_pack_id || '';
  const sessionId = session?.id;
  if (!userId || !coins || !sessionId) return { ok: false, reason: 'missing_meta' };

  const ledger = await mongo.getCollection('wallet_ledger');
  if (ledger) {
    const existing = await ledger.findOne({
      user_id: userId,
      type: 'stripe_purchase',
      'meta.sessionId': sessionId,
    });
    if (existing) return { ok: true, duplicate: true };
  }

  await giftsStore.creditCoins(userId, coins, 'stripe_purchase', {
    sessionId,
    packId,
    payment_intent: session.payment_intent || null,
  });
  return { ok: true, userId, coins };
}

async function handleStripeWebhook(rawBody, signature) {
  const stripe = getStripe();
  if (!stripe) {
    const err = new Error('Stripe not configured');
    err.status = 503;
    throw err;
  }
  const secret = process.env.STRIPE_WEBHOOK_SECRET && String(process.env.STRIPE_WEBHOOK_SECRET).trim();
  let event;
  if (secret) {
    event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  } else {
    // Dev-only: parse without verify when webhook secret unset
    event = JSON.parse(Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody));
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    if (session.payment_status === 'paid' || session.status === 'complete') {
      return fulfillCheckoutSession(session);
    }
  }
  return { ok: true, ignored: event.type };
}

module.exports = {
  packs,
  findPack,
  stripeEnabled,
  createCoinCheckout,
  handleStripeWebhook,
  fulfillCheckoutSession,
};
