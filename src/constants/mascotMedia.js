/**
 * KLIQ365 dragon mascot media (drop-in v2).
 *
 * - dragon-hero.mp4 — silent loop/ambient (Showcase)
 * - dragon-hero-audio.mp4 — same animation WITH soundtrack (login splash + tap sound)
 *
 * Studio file picker can override via localStorage. CLI:
 *   npm run import:mascot-audio -- path/to/clip.mp3
 */
export const MASCOT_VIDEO = '/mascot/dragon-hero.mp4';
export const MASCOT_VIDEO_POSTER = '/mascot/dragon-hero-poster.jpg';
/** Preferred splash / tap-to-hear source (includes audio track). */
export const MASCOT_VIDEO_WITH_AUDIO = '/mascot/dragon-hero-audio.mp4';

export const MASCOT_AUDIO_STORAGE_KEY = 'kliq365-mascot-audio-url';
export const MASCOT_VIDEO_STORAGE_KEY = 'kliq365-mascot-video-url';

/** Tried in order until one responds 200 (after localStorage override). */
export const MASCOT_AUDIO_CANDIDATES = [
  '/mascot/dragon-hero-audio.mp4',
  '/mascot/dragon-hero-audio.mp3',
  '/mascot/dragon-hero-audio.m4a',
  '/mascot/dragon-hero-audio.wav',
  '/mascot/dragon-hero-audio.ogg',
];

let resolvedAudioUrl = undefined; // undefined = not probed; null = none; string = url

function readStored(key) {
  if (typeof localStorage === 'undefined') return null;
  try {
    const v = localStorage.getItem(key);
    return v && String(v).trim() ? String(v).trim() : null;
  } catch {
    return null;
  }
}

export function getMascotVideoUrl() {
  return readStored(MASCOT_VIDEO_STORAGE_KEY) || MASCOT_VIDEO;
}

export function getMascotPosterUrl() {
  return MASCOT_VIDEO_POSTER;
}

export function resetMascotAudioCache() {
  resolvedAudioUrl = undefined;
}

/**
 * @param {'audio' | 'video'} kind
 * @param {string | null} url
 */
export function setMascotMediaOverride(kind, url) {
  if (typeof localStorage === 'undefined') return;
  const key = kind === 'video' ? MASCOT_VIDEO_STORAGE_KEY : MASCOT_AUDIO_STORAGE_KEY;
  try {
    if (!url) localStorage.removeItem(key);
    else localStorage.setItem(key, url);
  } catch {
    /* quota / private mode */
  }
  if (kind === 'audio') resetMascotAudioCache();
}

export async function resolveMascotAudioUrl() {
  const stored = readStored(MASCOT_AUDIO_STORAGE_KEY);
  if (stored) {
    resolvedAudioUrl = stored;
    return stored;
  }
  if (resolvedAudioUrl !== undefined) return resolvedAudioUrl;
  if (typeof fetch !== 'function') {
    resolvedAudioUrl = null;
    return null;
  }
  for (const url of MASCOT_AUDIO_CANDIDATES) {
    try {
      const res = await fetch(url, { method: 'HEAD', cache: 'no-cache' });
      if (res.ok) {
        resolvedAudioUrl = url;
        return url;
      }
    } catch {
      /* try next */
    }
  }
  resolvedAudioUrl = null;
  return null;
}
