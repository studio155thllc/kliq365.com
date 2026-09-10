'use strict';

/**
 * Live Stripe flows for paid event tickets (Checkout) and ID verification
 * (Stripe Identity), ported from the reference backend to Mongo.
 *
 * Everything here self-disables cleanly: with no STRIPE_SECRET_KEY the session
 * creators throw a 503 and the webhooks reject unverifiable payloads, so the
 * app boots and behaves exactly as before until the keys are set.
 *
 * Env:
 *   STRIPE_SECRET_KEY                 — required to enable any of this
 *   STRIPE_TICKET_WEBHOOK_SECRET      — (falls back to STRIPE_WEBHOOK_SECRET)
 *   STRIPE_IDENTITY_WEBHOOK_SECRET    — (falls back to STRIPE_WEBHOOK_SECRET)
 *   PUBLIC_APP_URL / APP_ORIGIN       — base for success/return URLs
 */
const Stripe = require('stripe');
const crypto = require('crypto');
const mongo = require('../db/mongo');

function stripeEnabled() {
  return Boolean(process.env.STRIPE_SECRET_KEY && String(process.env.STRIPE_SECRET_KEY).trim());
}

function getStripe() {
  if (!stripeEnabled()) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2024-11-20.acacia' });
}

function notConfigured() {
  const err = new Error('Payments are not configured (set STRIPE_SECRET_KEY).');
  err.status = 503;
  return err;
}

function publicBase() {
  return (
    String(process.env.PUBLIC_APP_URL || process.env.APP_ORIGIN || process.env.APP_URL || '')
      .trim()
      .replace(/\/$/, '') || 'https://kliq365.com'
  );
}

const ticketCode = () =>
  `KLQ-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

/* ----------------------------- Paid tickets ----------------------------- */

/**
 * Create a Stripe Checkout session for a paid ticket type. The ticket row is
 * only written by the webhook after Stripe confirms payment.
 */
async function createTicketCheckout({ event, ticketType, quantity, userId, currency }) {
  const stripe = getStripe();
  if (!stripe) throw notConfigured();
  const qty = Math.min(Math.max(parseInt(quantity, 10) || 1, 1), 10);
  const base = publicBase();
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        quantity: qty,
        price_data: {
          currency: String(currency || 'usd').toLowerCase(),
          unit_amount: Number(ticketType.priceCents),
          product_data: { name: `${event.title} — ${ticketType.name}` },
        },
      },
    ],
    client_reference_id: String(userId),
    metadata: {
      userId: String(userId),
      eventId: String(event.id),
      ticketTypeId: String(ticketType.id),
      quantity: String(qty),
    },
    success_url: `${base}/events/${event.slug}?ticket=success`,
    cancel_url: `${base}/events/${event.slug}?ticket=cancelled`,
  });
  return { checkoutUrl: session.url, sessionId: session.id };
}

/** Verify + handle the ticket Checkout webhook. Issues tickets idempotently. */
async function handleTicketWebhook(rawBody, signature) {
  const stripe = getStripe();
  const secret =
    (process.env.STRIPE_TICKET_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!stripe || !secret) {
    const err = new Error('Ticket webhook is not configured');
    err.status = 503;
    throw err;
  }
  const event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  if (event.type !== 'checkout.session.completed') return { received: true };

  const s = event.data.object;
  const { userId, eventId, ticketTypeId } = s.metadata || {};
  const qty = parseInt(s.metadata?.quantity, 10) || 1;
  if (!userId || !ticketTypeId || !eventId) return { received: true };

  const ticketsCol = await mongo.getCollection('tickets');
  const eventsCol = await mongo.getCollection('events');
  if (!ticketsCol) return { received: true }; // no durable store — nothing to do

  // Idempotency: never issue twice for the same Stripe session.
  const dupe = await ticketsCol.findOne({ payment_ref: s.id });
  if (dupe) return { received: true, duplicate: true };

  const evDoc = eventsCol ? await eventsCol.findOne({ id: String(eventId) }) : null;
  const types = (evDoc && (evDoc.ticket_types || evDoc.ticketTypes)) || [];
  const type = types.find((t) => String(t.id) === String(ticketTypeId));

  const now = new Date().toISOString();
  const docs = [];
  for (let i = 0; i < qty; i += 1) {
    docs.push({
      id: `tk_${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`,
      user_id: String(userId),
      event_id: String(eventId),
      event_title: evDoc?.title || '',
      ticket_type_name: type?.name || 'Ticket',
      code: ticketCode(),
      amount_cents: Math.round((s.amount_total || 0) / qty),
      status: 'paid',
      payment_ref: s.id,
      purchased_at: now,
    });
  }
  await ticketsCol.insertMany(docs);

  // Decrement remaining on the purchased type.
  if (evDoc && type) {
    const newTypes = types.map((t) =>
      String(t.id) === String(ticketTypeId)
        ? { ...t, remaining: Math.max(0, Number(t.remaining ?? 0) - qty) }
        : t,
    );
    await eventsCol.updateOne(
      { id: String(eventId) },
      { $set: { ticket_types: newTypes, ticketTypes: newTypes } },
    );
  }
  return { received: true, issued: qty };
}

/* --------------------------- Stripe Identity ---------------------------- */

async function createIdentitySession({ userId }) {
  const stripe = getStripe();
  if (!stripe) throw notConfigured();
  const base = publicBase();
  const session = await stripe.identity.verificationSessions.create({
    type: 'document',
    metadata: { userId: String(userId) },
    options: { document: { require_matching_selfie: true } },
    return_url: `${base}/verification?check=done`,
  });

  // Record a pending verification request (mirrors the trust flow).
  const verifications = await mongo.getCollection('verifications');
  if (verifications) {
    await verifications.insertOne({
      id: `vrf_${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`,
      user_id: String(userId),
      category: 'identity',
      links: '',
      status: 'pending',
      provider_ref: session.id,
      created_at: new Date().toISOString(),
    });
  }
  return { url: session.url, sessionId: session.id };
}

async function handleIdentityWebhook(rawBody, signature) {
  const stripe = getStripe();
  const secret =
    (process.env.STRIPE_IDENTITY_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!stripe || !secret) {
    const err = new Error('Identity webhook is not configured');
    err.status = 503;
    throw err;
  }
  const event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  const session = event.data.object;
  const userId = session.metadata?.userId;
  if (!userId) return { received: true };

  const usersCol = await mongo.getCollection('users');
  const verifications = await mongo.getCollection('verifications');

  if (event.type === 'identity.verification_session.verified') {
    if (usersCol) await usersCol.updateOne({ id: String(userId) }, { $set: { verified: true } });
    if (verifications) {
      await verifications.updateOne(
        { provider_ref: session.id },
        { $set: { status: 'approved', reviewed_at: new Date().toISOString() } },
      );
    }
  } else if (
    event.type === 'identity.verification_session.requires_input' ||
    event.type === 'identity.verification_session.canceled'
  ) {
    if (verifications) {
      await verifications.updateOne(
        { provider_ref: session.id },
        { $set: { status: 'rejected', reviewed_at: new Date().toISOString() } },
      );
    }
  }
  return { received: true };
}

module.exports = {
  stripeEnabled,
  createTicketCheckout,
  handleTicketWebhook,
  createIdentitySession,
  handleIdentityWebhook,
};
