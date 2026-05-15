import { RADIO_GENOME_KEYS, STATIC_RADIO_CATALOG } from './catalog.js';

export { STATIC_RADIO_CATALOG };

/** @typedef {{ id: string; title: string; artist: string; genres: string[]; genome: Record<string, number>; audioUrl: string }} RadioTrack */

export function vectorFromGenome(genome) {
  return RADIO_GENOME_KEYS.map((k) => Number(genome[k] ?? 0.5));
}

export function cosineSimilarity(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

export function blendVectors(pref, target, alpha) {
  return pref.map((v, i) => v * (1 - alpha) + target[i] * alpha);
}

export function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h;
}

/** Higher score = stronger seed match for starting the station. */
export function scoreSeedMatch(query, track) {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const tokens = q.split(/\s+/).filter(Boolean);
  const hay = `${track.title} ${track.artist} ${track.genres.join(' ')}`.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (hay.includes(t)) score += 12;
  }
  const hints = [
    [/chill|calm|relax|ambient|spa|sleep/, ['ambient', 'downtempo', 'chill']],
    [/party|dance|club|edm|energy|workout/, ['edm', 'house', 'groove']],
    [/rock|guitar|band/, ['rock', 'alternative']],
    [/jazz|swing|sax/, ['jazz', 'fusion']],
    [/pop|radio|hit/, ['pop', 'radio']],
    [/cinematic|film|epic/, ['synth', 'cinematic']],
    [/funk|groove|bass/, ['groove', 'funk']],
    [/synth|electronic|techno/, ['synth', 'electronic', 'edm']],
    [/soundhelix|session/, ['session']],
    [/instrumental/, ['electronic', 'ambient', 'cinematic']],
  ];
  for (const [re, tags] of hints) {
    if (re.test(q)) {
      for (const g of track.genres) {
        if (tags.some((tag) => g.includes(tag) || tag.includes(g))) score += 8;
      }
    }
  }
  return score;
}

export function findSeedTrack(query, catalog) {
  let best = catalog[0];
  let bestScore = -1;
  for (const t of catalog) {
    const s = scoreSeedMatch(query, t);
    if (s > bestScore) {
      bestScore = s;
      best = t;
    }
  }
  if (bestScore < 8 && query.trim().length > 0) {
    const idx = Math.abs(hashCode(query.trim())) % catalog.length;
    best = catalog[idx];
  }
  return best;
}

function jitterFromId(id) {
  return ((Math.abs(hashCode(id)) % 1000) / 1000) * 0.06;
}

/**
 * Pick the next track from taste vector + seed anchor, excluding thumbs-down and recent history.
 * @param {object} opts
 * @param {RadioTrack[]} opts.catalog
 * @param {string} opts.currentId
 * @param {number[]} opts.preferenceVector
 * @param {string[]} opts.dislikedIds
 * @param {string[]} opts.historyIds
 * @param {number[]} opts.seedGenomeVector
 */
export function pickNextTrack({
  catalog,
  currentId,
  preferenceVector,
  dislikedIds,
  historyIds,
  seedGenomeVector,
}) {
  const disliked = new Set(dislikedIds);
  const history = new Set(historyIds);
  let best = null;
  let bestScore = -Infinity;

  const tryPick = (excludeHistory) => {
    for (const t of catalog) {
      if (t.id === currentId) continue;
      if (disliked.has(t.id)) continue;
      if (excludeHistory && history.has(t.id)) continue;
      const tv = vectorFromGenome(t.genome);
      const score =
        cosineSimilarity(preferenceVector, tv) * 3 +
        cosineSimilarity(seedGenomeVector, tv) * 0.55 +
        jitterFromId(t.id);
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
  };

  tryPick(true);
  if (!best) tryPick(false);
  if (!best) {
    best = catalog.find((t) => !disliked.has(t.id) && t.id !== currentId) || catalog[0];
  }
  return best;
}

const STORAGE_DISLIKES = 'kliq365-radio-dislikes';

export function loadDislikedIds() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_DISLIKES);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveDislikedIds(ids) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_DISLIKES, JSON.stringify([...new Set(ids)]));
  } catch {
    /* ignore quota */
  }
}
