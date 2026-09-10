const BANNED = /(dicebear|gravatar|ui-avatars|boringavatars|robohash|placeholder|initials|\/api\/avatar)/i;

/** True only for a real, uploaded https photo (no generated/placeholder avatars). */
export function isRealPhoto(url?: string | null): url is string {
  return !!url && /^https:\/\//i.test(url) && !BANNED.test(url);
}

export function assertRealPhoto(url?: string | null): string {
  if (!isRealPhoto(url)) {
    throw new Error('A real profile photo is required — generated avatars are not allowed.');
  }
  return url;
}
