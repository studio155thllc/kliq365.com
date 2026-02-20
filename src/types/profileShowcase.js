/**
 * ProfileShowcase schema - pinned posts, featured assets, achievements
 * @see JSON Schema from API spec
 */

/** @typedef {'top_fan'|'subscriber'|'streamer'|'creator'|'verified'} AchievementType */

/**
 * @typedef {Object} Achievement
 * @property {AchievementType} type
 * @property {string} [title]
 * @property {string} [description]
 * @property {string} [icon]
 * @property {string} [earned_date] - ISO date-time
 */

/**
 * @typedef {Object} ProfileShowcase
 * @property {string} user_email - Required
 * @property {string[]} [pinned_posts] - Array of post IDs
 * @property {string} [featured_background_id] - AI Studio background ID
 * @property {string} [featured_avatar_id] - AI Studio avatar ID
 * @property {Achievement[]} [achievements]
 * @property {boolean} [showcase_enabled]
 */

/** @type {AchievementType[]} */
export const ACHIEVEMENT_TYPES = ['top_fan', 'subscriber', 'streamer', 'creator', 'verified'];

/** Default achievement config for display */
export const ACHIEVEMENT_CONFIG = {
  top_fan: { label: 'Top Fan', icon: '🔥', color: 'from-amber-500 to-orange-500' },
  subscriber: { label: 'Subscriber', icon: '⭐', color: 'from-emerald-500 to-teal-500' },
  streamer: { label: 'Streamer', icon: '📺', color: 'from-red-500 to-pink-500' },
  creator: { label: 'Creator', icon: '✨', color: 'from-indigo-500 to-purple-500' },
  verified: { label: 'Verified', icon: '✓', color: 'from-blue-500 to-cyan-500' },
};

/**
 * Create default ProfileShowcase for a user
 * @param {string} userEmail
 * @param {boolean} [includeSeedAchievements=false] - Include demo achievements for UI
 * @returns {ProfileShowcase}
 */
export function createDefaultProfileShowcase(userEmail, includeSeedAchievements = true) {
  const email = (userEmail && String(userEmail).trim()) || 'user@kliq365.com';
  const achievements = includeSeedAchievements
    ? [
        { type: 'verified', title: 'Verified', description: 'KLIQ365 verified member', earned_date: new Date().toISOString() },
        { type: 'creator', title: 'Creator', description: 'Content creator on KLIQ365', earned_date: new Date().toISOString() },
      ]
    : [];
  return {
    user_email: email,
    pinned_posts: [],
    featured_background_id: null,
    featured_avatar_id: null,
    achievements,
    showcase_enabled: true,
  };
}
