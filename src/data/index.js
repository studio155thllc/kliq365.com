/**
 * All KLIQ365 users and profiles - imported from Base44 migration / seed data.
 * Data is migrated to IndexedDB (kliq365-db) for persistent storage.
 */
import { seedUsers, seedUsersAsSuggestions, PLACEHOLDER_AVATAR } from './seedUsers.js';
import { seedGames } from './seedGames.js';
import { seedChessGames } from './seedChessGames.js';
import { seedChessInvites } from './seedChessInvites.js';
import { seedChessMessages } from './seedChessMessages.js';
import { seedAdCampaigns } from './seedAdCampaigns.js';
import { seedJobListings } from './seedJobListings.js';
import { seedJobTemplates } from './seedJobTemplates.js';
import { seedJobPostingDrafts } from './seedJobPostingDrafts.js';
import { seedGroups } from './seedGroups.js';
import { getAllUsers } from './kliq365Db.js';

export { seedUsers, seedUsersAsSuggestions, PLACEHOLDER_AVATAR, seedGames, seedChessGames, seedChessInvites, seedChessMessages, seedAdCampaigns, seedJobListings, seedJobTemplates, seedJobPostingDrafts, seedGroups };

/** Resolve users from IndexedDB if migrated, else seed data */
export async function getUsersFromDb() {
  try {
    const dbUsers = await getAllUsers();
    if (dbUsers && dbUsers.length > 0) return dbUsers;
  } catch (_) {}
  return seedUsers;
}

/** Full profile shape for sync store / UI (adds followers, following, posts) */
export function getUsersWithFullProfiles() {
  return seedUsers.map((u) => ({
    ...u,
    full_name: u.displayName || u.name,
    followers: u.followers ?? 0,
    following: u.following ?? 0,
    posts: u.posts ?? 0,
    bio: u.bio || '',
  }));
}

/** For stories row - only the current user's "Add Story" button.
 *  Real stories come from the syncStore (user-created). */
export function getUsersAsStories(currentUserAvatar) {
  return [
    {
      id: 'own',
      username: 'Add Story',
      avatar: currentUserAvatar || PLACEHOLDER_AVATAR,
      hasStory: false,
      isOwn: true,
    },
  ];
}

/** For "Suggested for You" - returns real registered users from IndexedDB.
 *  Falls back to empty array so no fake accounts appear. */
export async function getSuggestedUsersAsync(currentUsername, limit = 6) {
  try {
    const dbUsers = await getAllUsers();
    if (dbUsers && dbUsers.length > 0) {
      return dbUsers
        .filter((u) => u.username !== currentUsername)
        .slice(0, limit)
        .map((u) => ({ ...u, mutuals: 0 }));
    }
  } catch (_) {}
  return [];
}

/** Sync wrapper kept for backward-compat - returns empty (no fake suggestions). */
export function getSuggestedUsers(_limit = 6) {
  return [];
}

/** Friends = users the current user explicitly follows.
 *  New users start with no auto-friends; follows are tracked in syncStore. */
export function getFriendUsernames(_currentUsername) {
  return [];
}

/** Message threads - returns only real conversations from syncStore.
 *  An empty array here means the UI shows "No messages yet." */
export function getMessageThreadsFromFriends(_currentUsername, _friendUsernames) {
  return [];
}
