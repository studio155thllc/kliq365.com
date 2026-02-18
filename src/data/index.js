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
  return seedUsers.map((u, i) => ({
    ...u,
    full_name: u.displayName || u.name,
    followers: Math.floor(100 + Math.random() * 5000),
    following: Math.floor(50 + Math.random() * 500),
    posts: Math.floor(10 + Math.random() * 200),
    bio: u.role === 'admin' ? 'KLIQ365 Community' : '',
  }));
}

/** For stories row - "Add Story" + first N-1 seed users */
export function getUsersAsStories(currentUserAvatar, limit = 9) {
  const others = seedUsers.slice(0, limit - 1);
  const own = {
    id: 'own',
    username: 'Add Story',
    avatar: currentUserAvatar || PLACEHOLDER_AVATAR,
    hasStory: false,
    isOwn: true,
  };
  return [
    own,
    ...others.map((u, i) => ({
      id: u.id,
      username: u.username,
      avatar: u.avatar || PLACEHOLDER_AVATAR,
      hasStory: true,
      isOwn: false,
      isLive: i === 0,
      viewers: i === 0 ? 1240 : undefined,
    })),
  ];
}

/** For "Suggested for You" - shuffle and take N */
export function getSuggestedUsers(limit = 6) {
  const shuffled = [...seedUsersAsSuggestions()].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, limit).map((u, i) => ({
    ...u,
    mutuals: Math.floor(1 + Math.random() * 15),
  }));
}

/** Friends = users the current user follows (for messages: only friends can message). Demo: first N seed users excluding self. */
export function getFriendUsernames(currentUsername) {
  if (!currentUsername) return [];
  return seedUsers
    .filter((u) => u.username !== currentUsername)
    .slice(0, 8)
    .map((u) => u.username);
}

/** Message threads from friends only - for Messages screen. Only shows conversations with users you follow. */
export function getMessageThreadsFromFriends(currentUsername, friendUsernames) {
  const friendNames = friendUsernames && friendUsernames.length > 0
    ? friendUsernames
    : getFriendUsernames(currentUsername);
  const threadData = [
    { lastMessage: 'Hey! Check out my new collection 🎨', time: '2m', unread: 3, online: true },
    { lastMessage: 'The AI demo was incredible!', time: '15m', unread: 0, online: true },
    { lastMessage: 'Sent you a photo', time: '1h', unread: 1, online: false },
    { lastMessage: 'See you at the meetup?', time: '3h', unread: 0, online: true },
    { lastMessage: 'Thanks for the feedback!', time: '5h', unread: 2, online: false },
  ];
  return threadData
    .map((m, i) => {
      const friendUsername = friendNames[i % friendNames.length];
      const u = seedUsers.find((s) => s.username === friendUsername);
      if (!u) return null;
      return {
        ...m,
        id: i + 1,
        user: u.displayName || u.name,
        username: u.username,
        avatar: u.avatar || PLACEHOLDER_AVATAR,
        verified: !!u.verified,
      };
    })
    .filter(Boolean);
}
