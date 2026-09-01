/**
 * Creator AI assistants — server-side OpenAI with usage metering + template fallbacks.
 */
const crypto = require('crypto');
const mongo = require('../db/mongo');

const DAILY_AI_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 40;

async function countTodayUsage(userId) {
  const col = await mongo.getCollection('ai_usage');
  if (!col) return 0;
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  return col.countDocuments({
    user_id: userId,
    created_at: { $gte: start.toISOString() },
  });
}

async function recordUsage(userId, feature, tokens = 0) {
  const col = await mongo.getCollection('ai_usage');
  if (!col) return;
  await col.insertOne({
    id: crypto.randomUUID(),
    user_id: userId,
    feature,
    tokens,
    created_at: new Date().toISOString(),
  });
}

async function callOpenAI(system, userContent, maxTokens = 120) {
  const apiKey = process.env.OPENAI_API_KEY && String(process.env.OPENAI_API_KEY).trim();
  if (!apiKey) return null;
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userContent },
      ],
      max_tokens: maxTokens,
    }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    console.warn('[ai]', data?.error?.message || resp.status);
    return null;
  }
  return {
    text: data?.choices?.[0]?.message?.content?.trim() || null,
    tokens: data?.usage?.total_tokens || 0,
  };
}

async function assertQuota(userId) {
  const used = await countTodayUsage(userId);
  if (used >= DAILY_AI_LIMIT) {
    const err = new Error(`Daily AI limit reached (${DAILY_AI_LIMIT}). Try again tomorrow.`);
    err.status = 429;
    throw err;
  }
  return used;
}

async function suggestBio({ userId, name, username, currentBio }) {
  await assertQuota(userId);
  const system =
    'Generate a short, engaging 1–2 sentence bio for a social media profile. Be professional yet personable. No hashtags unless asked.';
  const userContent = `Create a bio for ${name || 'a creator'}${username ? ` (@${username})` : ''}.${
    currentBio ? ` Current bio: "${currentBio}" — improve it.` : ''
  }`;
  const ai = await callOpenAI(system, userContent, 80);
  let suggestion = ai?.text;
  if (!suggestion) {
    const fallbacks = [
      `Creating on KLIQ365 — connecting people through real moments.`,
      `${name || 'Creator'} · building community one post at a time.`,
      `Stories, live, and conversations that matter.`,
    ];
    suggestion = fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }
  await recordUsage(userId, 'suggest_bio', ai?.tokens || 0);
  return { suggestion, provider: ai ? 'openai' : 'fallback' };
}

async function suggestCaption({ userId, topic, tone }) {
  await assertQuota(userId);
  const system =
    'Write one social media caption (1–3 sentences) for KLIQ365. Natural voice, no spammy CTAs, optional 3–5 hashtags at the end.';
  const userContent = `Topic: ${topic || 'everyday life'}. Tone: ${tone || 'friendly'}.`;
  const ai = await callOpenAI(system, userContent, 140);
  let caption = ai?.text;
  if (!caption) {
    caption = `${topic || 'New moment'} on KLIQ365 — glad you are here.\n\n#kliq365 #creators #community`;
  }
  await recordUsage(userId, 'suggest_caption', ai?.tokens || 0);
  return { caption, provider: ai ? 'openai' : 'fallback' };
}

async function suggestHashtags({ userId, topic }) {
  await assertQuota(userId);
  const system =
    'Return 8–12 relevant social hashtags as a single space-separated line, each starting with #. No other text.';
  const userContent = `Topic: ${topic || 'lifestyle creator'}`;
  const ai = await callOpenAI(system, userContent, 80);
  let hashtags = ai?.text;
  if (!hashtags) {
    hashtags = '#kliq365 #creators #community #live #reels #social #fyp #content';
  }
  await recordUsage(userId, 'suggest_hashtags', ai?.tokens || 0);
  return { hashtags, provider: ai ? 'openai' : 'fallback' };
}

async function getAiUsage(userId) {
  const used = await countTodayUsage(userId);
  return {
    usedToday: used,
    dailyLimit: DAILY_AI_LIMIT,
    remaining: Math.max(0, DAILY_AI_LIMIT - used),
    openaiConfigured: Boolean(process.env.OPENAI_API_KEY && String(process.env.OPENAI_API_KEY).trim()),
  };
}

module.exports = {
  suggestBio,
  suggestCaption,
  suggestHashtags,
  getAiUsage,
};
