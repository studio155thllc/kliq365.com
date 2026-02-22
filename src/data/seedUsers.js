/**
 * Placeholder avatar and empty seed users - app uses real registered users only.
 */
export const PLACEHOLDER_AVATAR = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200';

/** @deprecated No demo/mock users. Use real users from IndexedDB or syncStore.realUsers. */
export const seedUsers = [];

/** For UI: same shape as suggestions. Returns empty - use real users from store/IndexedDB. */
export function seedUsersAsSuggestions() {
  return [];
}
