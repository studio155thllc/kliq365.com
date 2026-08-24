import { getApiBaseUrl } from '@/api/standaloneClient';
import { getAuthToken } from '@/lib/authToken';

function authHeaders(extra = {}) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function root() {
  return getApiBaseUrl() || '/api';
}

async function parse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function fetchStudioAnalytics() {
  return parse(await fetch(`${root()}/studio/analytics`, { headers: authHeaders() }));
}

export async function fetchStudioAudience() {
  return parse(await fetch(`${root()}/studio/audience`, { headers: authHeaders() }));
}

export async function fetchStudioCrm() {
  return parse(await fetch(`${root()}/studio/crm`, { headers: authHeaders() }));
}

export async function fetchStudioRevenue() {
  return parse(await fetch(`${root()}/studio/revenue`, { headers: authHeaders() }));
}

export async function fetchAiUsage() {
  return parse(await fetch(`${root()}/ai/usage`, { headers: authHeaders() }));
}

export async function suggestCaption(topic, tone) {
  return parse(
    await fetch(`${root()}/ai/suggest-caption`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ topic, tone }),
    }),
  );
}

export async function suggestHashtags(topic) {
  return parse(
    await fetch(`${root()}/ai/suggest-hashtags`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ topic }),
    }),
  );
}

export async function suggestBio(payload) {
  return parse(
    await fetch(`${root()}/ai/suggest-bio`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload || {}),
    }),
  );
}

export async function fetchGiftCatalog() {
  return parse(await fetch(`${root()}/gifts/catalog`, { headers: authHeaders() }));
}

export async function fetchGiftWallet() {
  return parse(await fetch(`${root()}/gifts/wallet`, { headers: authHeaders() }));
}

export async function claimDailyCheers() {
  return parse(
    await fetch(`${root()}/gifts/claim-daily`, {
      method: 'POST',
      headers: authHeaders(),
      body: '{}',
    }),
  );
}

export async function sendLiveGift({ toUsername, giftId, channel }) {
  return parse(
    await fetch(`${root()}/gifts/send`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ toUsername, giftId, channel }),
    }),
  );
}

export async function fetchCoinPacks() {
  return parse(await fetch(`${root()}/gifts/coin-packs`, { headers: authHeaders() }));
}

export async function startCoinCheckout(packId) {
  return parse(
    await fetch(`${root()}/gifts/checkout`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ packId }),
    }),
  );
}

export async function fetchChannelGifts(channel) {
  const ch = encodeURIComponent(String(channel || ''));
  return parse(await fetch(`${root()}/gifts/channel/${ch}`, { headers: authHeaders() }));
}
