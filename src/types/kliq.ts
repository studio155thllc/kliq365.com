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

export interface KliqVideoChannel {
  username: string;
  displayName: string;
  avatarUrl?: string;
  subscriberCount: number;
  subscribed: boolean;
}

export interface KliqVideo {
  id: string;
  title: string;
  description: string;
  status: "uploading" | "ready" | "errored";
  playbackId: string | null;
  hlsUrl: string | null;
  thumbnailUrl: string | null;
  durationSec: number;
  views: number;
  createdAt: string;
  channel: KliqVideoChannel;
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
}

export interface KliqVideoComment {
  id: string;
  videoId: string;
  text: string;
  author: KliqUser;
  createdAt: string;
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
