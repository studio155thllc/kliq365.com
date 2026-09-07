/**
 * Guest / missing avatar — empty so UI shows a neutral icon, not a stock person's face.
 * (Previous Unsplash portrait looked like "someone else's profile pic" after logout.)
 */
export const PLACEHOLDER_AVATAR = '';

/** @deprecated No demo/mock users. Use real users from IndexedDB or syncStore.realUsers. */
export const seedUsers = [];

/** For UI: same shape as suggestions. Returns empty - use real users from store/IndexedDB. */
export function seedUsersAsSuggestions() {
  return [];
}
