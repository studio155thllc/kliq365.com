/**
 * Shared KLIQ domain models used by the modern (Lovable-generated) UI.
 *
 * These are the camelCase, view-friendly shapes the React components consume.
 * The KLIQ365 Express backend returns snake_case / flattened records, so the
 * adapters in `src/api/kliqAdapters.ts` translate between the two. Keep this
 * file as the single source of truth for the client-facing data contract.
 */

export interface KliqUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  verified?: boolean;
  bio?: string;
  followersCount?: number;
  followingCount?: number;
}

export interface KliqProfile extends KliqUser {
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing: boolean;
}

export interface KliqCommunity {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  coverUrl: string;
  membersCount: number;
  postsToday: number;
  isPrivate: boolean;
  joined: boolean;
  moderators: KliqUser[];
}

export interface KliqComment {
  id: string;
  postId: string;
  author: KliqUser;
  text: string;
  createdAt: string;
  likesCount: number;
}

export interface KliqPost {
  id: string;
  author: KliqUser;
  text: string;
  mediaUrl?: string | undefined;
  mediaType?: "image" | "video" | undefined;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  likedByMe: boolean;
}

export interface NewPostInput {
  text: string;
  mediaFile?: File | null;
}

export interface KliqStory {
  id: string;
  author: KliqUser;
  mediaUrl: string;
  mediaType: "image" | "video";
  caption?: string | undefined;
  createdAt: string;
  /** Stories expire 24h after creation. */
  expiresAt: string;
  viewedByMe: boolean;
}

export interface NewStoryInput {
  mediaUrl?: string;
  mediaFile?: File | null;
  caption?: string;
}

/** A page of feed results returned by `kliqApi.getFeed`. */
export interface KliqFeedPage {
  posts: KliqPost[];
  nextCursor: string | null;
}

/** A creator-owned KliqRadio station (see `GET /api/radio/stations`). */
export interface KliqRadioStation {
  id: string;
  name: string;
  genre: string;
  description: string;
  coverUrl: string;
  streamUrl: string;
  owner: KliqUser;
  followersCount: number;
  /** Live distinct listeners within the heartbeat freshness window. */
  listeners: number;
  following: boolean;
  createdAt: string;
}

/** Payload for creating a station (`POST /api/radio/stations`). */
export interface NewRadioStationInput {
  name: string;
  genre: string;
  description?: string;
  coverUrl?: string;
  streamUrl: string;
}

/** Result of toggling a station follow (`POST /api/radio/stations/:id/follow`). */
export interface RadioFollowResult {
  following: boolean;
  followersCount: number;
}

/** A game in the hub catalog (`GET /api/games`). */
export interface KliqGame {
  id: string;
  slug: string;
  title: string;
  category: string;
  coverUrl: string;
}

/** A single leaderboard row (`GET /api/games/:slug/leaderboard`). */
export interface KliqLeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  score: number;
  isMe: boolean;
}

/** A leaderboard: the top rows plus the viewer's own row (even if outside the top). */
export interface KliqLeaderboard {
  entries: KliqLeaderboardEntry[];
  me: KliqLeaderboardEntry | null;
}

/** Result of submitting a score (`POST /api/games/:slug/scores`). */
export interface KliqScoreResult {
  personalBest: number;
  rank: number;
}

/** A friend challenge for a game (see the games challenge endpoints). */
export interface KliqGameChallenge {
  id: string;
  slug: string;
  gameTitle: string;
  status: "pending" | "accepted" | "declined";
  from: KliqUser;
  to: KliqUser;
  createdAt: string;
  updatedAt: string;
}

/** The viewer's incoming + outgoing challenges (`GET /api/games/challenges`). */
export interface KliqChallengeInbox {
  incoming: KliqGameChallenge[];
  outgoing: KliqGameChallenge[];
}
