'use strict';

/**
 * Profile photo policy: every account must carry a REAL uploaded photo URL.
 * Generated/placeholder avatars (dicebear, gravatar, ui-avatars, boringavatars,
 * robohash, *-placeholder, initials generators) and this app's own on-the-fly
 * initials endpoint (`/api/avatar`) are not allowed. HTTPS only.
 */
const BANNED = /(dicebear|gravatar|ui-avatars|boringavatars|robohash|placeholder|initials|\/api\/avatar)/i;

function isRealPhotoUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (BANNED.test(url)) return false;
  return true;
}

/** Throws an Error with `.status = 400` when the photo isn't a real uploaded https URL. */
function assertRealPhotoUrl(url) {
  if (typeof url !== 'string' || !url.trim()) {
    const e = new Error('A profile photo is required.');
    e.status = 400;
    throw e;
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    const e = new Error('Profile photo must be a valid URL.');
    e.status = 400;
    throw e;
  }
  if (parsed.protocol !== 'https:') {
    const e = new Error('Profile photo must be served over https.');
    e.status = 400;
    throw e;
  }
  if (BANNED.test(url)) {
    const e = new Error('Generated avatars are not allowed. Upload a real photo.');
    e.status = 400;
    throw e;
  }
  return url.trim();
}

module.exports = { assertRealPhotoUrl, isRealPhotoUrl, BANNED };
