'use strict';

/**
 * Gated Typesense client (REST over fetch — no SDK dependency).
 *
 * Enable by setting TYPESENSE_HOST + TYPESENSE_API_KEY (Railway injects these
 * from the Typesense service). Optional TYPESENSE_PROTOCOL (default http, since
 * Railway private networking is http) and TYPESENSE_PORT (default 8108).
 *
 * Everything is best-effort and non-blocking: when unconfigured or unreachable,
 * indexing is a no-op and search returns null so callers fall back to Mongo.
 */

function baseUrl() {
  const host = String(process.env.TYPESENSE_HOST || '').trim();
  if (!host) return null;
  if (/^https?:\/\//i.test(host)) return host.replace(/\/$/, '');
  const protocol = String(process.env.TYPESENSE_PROTOCOL || 'http').trim();
  const port = String(process.env.TYPESENSE_PORT || '8108').trim();
  return host.includes(':') ? `${protocol}://${host}` : `${protocol}://${host}:${port}`;
}

function apiKey() {
  return String(process.env.TYPESENSE_API_KEY || '').trim();
}

function enabled() {
  return Boolean(baseUrl() && apiKey());
}

async function ts(path, { method = 'GET', body, timeoutMs = 4000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${baseUrl()}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'X-TYPESENSE-API-KEY': apiKey(),
        ...(body != null ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body != null ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    });
  } finally {
    clearTimeout(timer);
  }
}

const COLLECTIONS = {
  posts: {
    name: 'posts',
    fields: [
      { name: 'id', type: 'string' },
      { name: 'text', type: 'string' },
      { name: 'author_username', type: 'string', optional: true },
      { name: 'author_name', type: 'string', optional: true },
      { name: 'created_at', type: 'int64' },
    ],
    default_sorting_field: 'created_at',
  },
  users: {
    name: 'users',
    fields: [
      { name: 'id', type: 'string' },
      { name: 'username', type: 'string' },
      { name: 'name', type: 'string', optional: true },
      { name: 'bio', type: 'string', optional: true },
    ],
  },
};

let ensured = false;
async function ensureCollections() {
  if (!enabled() || ensured) return;
  for (const c of Object.values(COLLECTIONS)) {
    try {
      const check = await ts(`/collections/${c.name}`);
      if (check.status === 404) await ts('/collections', { method: 'POST', body: c });
    } catch (_) {
      /* best-effort */
    }
  }
  ensured = true;
}

async function indexPost(post) {
  if (!enabled() || !post) return;
  try {
    await ensureCollections();
    await ts('/collections/posts/documents?action=upsert', {
      method: 'POST',
      body: {
        id: String(post.id),
        text: String(post.content || post.text || ''),
        author_username: post.author_username || '',
        author_name: post.author_name || '',
        created_at: Math.floor(new Date(post.created_at || Date.now()).getTime() / 1000),
      },
    });
  } catch (_) {
    /* non-blocking */
  }
}

async function indexUser(user) {
  if (!enabled() || !user) return;
  try {
    await ensureCollections();
    await ts('/collections/users/documents?action=upsert', {
      method: 'POST',
      body: {
        id: String(user.id),
        username: user.username || '',
        name: user.name || user.full_name || '',
        bio: user.bio || '',
      },
    });
  } catch (_) {
    /* non-blocking */
  }
}

/** Ranked, typo-tolerant id list for a query, or null to signal "fall back". */
async function searchIds(collection, q, queryBy, limit = 50) {
  if (!enabled() || !q) return null;
  try {
    const params = new URLSearchParams({
      q,
      query_by: queryBy,
      per_page: String(Math.min(limit, 100)),
    });
    const res = await ts(`/collections/${collection}/documents/search?${params.toString()}`);
    if (!res.ok) return null;
    const data = await res.json();
    return (data.hits || []).map((h) => String(h.document && h.document.id)).filter(Boolean);
  } catch (_) {
    return null;
  }
}

module.exports = { enabled, baseUrl, ensureCollections, indexPost, indexUser, searchIds };
