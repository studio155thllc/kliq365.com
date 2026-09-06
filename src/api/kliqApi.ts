/**
 * Typed KLIQ API service for the modern UI.
 *
 * This is a thin, strongly-typed layer over the existing JS API clients
 * (`standaloneClient`, `postsApi`). It returns the client-facing `Kliq*`
 * domain models so Lovable-generated components can consume the real
 * KLIQ365 backend without knowing its wire format.
 *
 * The underlying clients are plain JS, so they are imported and re-typed
 * locally to keep this module type-safe.
 */

import apiClient from "@/api/standaloneClient";
import {
  createPostEntity,
  fetchPostEntities,
  fetchUsersList,
} from "@/api/postsApi";
import {
  adaptComment,
  adaptPost,
  adaptProfile,
  adaptUser,
  toCreatePostPayload,
} from "@/api/kliqAdapters";
import type {
  KliqComment,
  KliqFeedPage,
  KliqPost,
  KliqProfile,
  KliqUser,
  NewPostInput,
} from "@/types/kliq";

type Dict = Record<string, unknown>;

interface CreatePostPayload {
  content: string;
  media: string[];
  visibility: string;
}

interface EntityClient {
  list: (params?: Dict) => Promise<unknown>;
  create: (data: Dict) => Promise<unknown>;
  get: (id: string) => Promise<unknown>;
  update: (id: string, data: Dict) => Promise<unknown>;
  delete: (id: string) => Promise<unknown>;
}

interface KliqApiClient {
  entities: Record<string, EntityClient>;
  upload: { file: (args: { file: File }) => Promise<{ file_url?: string }> };
  social: {
    follow: (username: string) => Promise<unknown>;
    unfollow: (username: string) => Promise<unknown>;
  };
}

const client = apiClient as unknown as KliqApiClient;
const createPost$ = createPostEntity as (p: CreatePostPayload) => Promise<unknown>;
const fetchFeed$ = fetchPostEntities as (params?: Dict) => Promise<{
  posts?: unknown[];
  items?: unknown[];
  nextCursor?: string | null;
}>;
const fetchUsers$ = fetchUsersList as () => Promise<unknown[]>;

export interface FeedParams {
  limit?: number;
  cursor?: string | null;
}

/** Fetch a page of feed posts, mapped to `KliqPost`. */
export async function getFeed(params: FeedParams = {}): Promise<KliqFeedPage> {
  const query: Dict = {};
  if (params.limit != null) query.limit = params.limit;
  if (params.cursor) query.cursor = params.cursor;
  const data = await fetchFeed$(query);
  const rawPosts: unknown[] = data?.posts ?? data?.items ?? [];
  return {
    posts: rawPosts.map((p) => adaptPost(p as Dict)),
    nextCursor: data?.nextCursor ?? null,
  };
}

/** Public user directory, mapped to `KliqUser`. */
export async function getUsers(): Promise<KliqUser[]> {
  const users = await fetchUsers$();
  return users.map((u) => adaptUser(u as Dict));
}

/** Public profile for a username, mapped to `KliqProfile` (includes `isFollowing` when authed). */
export async function getProfile(username: string): Promise<KliqProfile> {
  const raw = await client.entities.users.get(username);
  return adaptProfile(raw as Dict);
}

/**
 * Create a post. If a media file is attached it is uploaded first and the
 * resulting URL is attached to the post.
 */
export async function createPost(input: NewPostInput): Promise<KliqPost> {
  let mediaUrl: string | null = null;
  if (input.mediaFile) {
    const uploaded = await client.upload.file({ file: input.mediaFile });
    mediaUrl = uploaded?.file_url ?? null;
  }
  const created = await createPost$(toCreatePostPayload(input, mediaUrl));
  return adaptPost(created as Dict);
}

/** Comments for a post, mapped to `KliqComment`. */
export async function getComments(postId: string): Promise<KliqComment[]> {
  const rows = await client.entities.comment.list({ post_id: postId });
  const list: unknown[] = Array.isArray(rows) ? rows : [];
  return list.map((c) => adaptComment(c as Dict));
}

/** Add a comment to a post. */
export async function addComment(
  postId: string,
  text: string,
): Promise<KliqComment> {
  const created = await client.entities.comment.create({
    post_id: postId,
    content: text,
  });
  return adaptComment(created as Dict);
}

/** Follow a user by username. */
export function followUser(username: string): Promise<unknown> {
  return client.social.follow(username);
}

/** Unfollow a user by username. */
export function unfollowUser(username: string): Promise<unknown> {
  return client.social.unfollow(username);
}

export const kliqApi = {
  getFeed,
  getUsers,
  getProfile,
  createPost,
  getComments,
  addComment,
  followUser,
  unfollowUser,
};

export default kliqApi;
