/**
 * KLIQ365 dragon mascot media.
 *
 * Default files live in /public/mascot/.
 * Import from disk via Studio → Mascot media (file picker), or:
 *   npm run import:mascot-audio -- path/to/clip.mp3
 */
export const MASCOT_VIDEO = '/mascot/dragon-hero.mp4';
export const MASCOT_VIDEO_POSTER = '/mascot/dragon-hero-poster.jpg';

export const MASCOT_AUDIO_STORAGE_KEY = 'kliq365-mascot-audio-url';
export const MASCOT_VIDEO_STORAGE_KEY = 'kliq365-mascot-video-url';

/** Tried in order until one responds 200 (after localStorage override). */
export const MASCOT_AUDIO_CANDIDATES = [
  '/mascot/dragon-hero-audio.mp3',
  '/mascot/dragon-hero-audio.m4a',
  '/mascot/dragon-hero-audio.wav',
  '/mascot/dragon-hero-audio.ogg',
  '/mascot/dragon-hero-audio.mp4',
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

/** Video URL: file-picker override, else default public path. */
export function getMascotVideoUrl() {
  return readStored(MASCOT_VIDEO_STORAGE_KEY) || MASCOT_VIDEO;
}

export function getMascotPosterUrl() {
  return MASCOT_VIDEO_POSTER;
}

/** Clear HEAD-probe cache after importing a new clip. */
export function resetMascotAudioCache() {
  resolvedAudioUrl = undefined;
}

/**
 * Persist a URL chosen via the Studio file picker (Blob CDN or data URL).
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

/** Resolve companion audio URL (override → public candidates). */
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
