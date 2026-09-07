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

import apiClient, { getApiBaseUrl } from "@/api/standaloneClient";
import { getAuthToken } from "@/lib/authToken";
import {
  createPostEntity,
  fetchPostEntities,
  fetchUsersList,
} from "@/api/postsApi";
import {
  adaptComment,
  adaptCommunity,
  adaptPost,
  adaptProfile,
  adaptStory,
  adaptUser,
  toCreatePostPayload,
} from "@/api/kliqAdapters";
import type {
  KliqComment,
  KliqCommunity,
  KliqFeedPage,
  KliqPost,
  KliqProfile,
  KliqStory,
  KliqUser,
  NewPostInput,
  NewStoryInput,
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

/** Authed JSON fetch for routes not covered by the entity proxy (e.g. nested user routes). */
async function apiFetch(path: string, init: RequestInit = {}): Promise<unknown> {
  const base = (getApiBaseUrl() || "").replace(/\/$/, "");
  const headers: Record<string, string> = {};
  // Let the browser set the multipart boundary for FormData bodies.
  if (!(init.body instanceof FormData)) headers["Content-Type"] = "application/json";
  try {
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch {
    /* ignore */
  }
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { ...headers, ...((init.headers as Record<string, string>) ?? {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = data as { message?: string; error?: string };
    const err = new Error(d.message || d.error || `HTTP ${res.status}`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return data;
}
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

/** A user's posts (newest first), mapped to `KliqPost[]`. */
export async function getUserPosts(username: string): Promise<KliqPost[]> {
  const data = await apiFetch(`/users/${encodeURIComponent(username)}/posts`);
  const list: unknown[] = Array.isArray(data)
    ? data
    : ((data as { posts?: unknown[] }).posts ?? []);
  return list.map((p) => adaptPost(p as Dict));
}

/** Toggle follow for a username. Returns the updated `KliqProfile`. */
export async function toggleFollow(username: string): Promise<KliqProfile> {
  const data = await apiFetch(`/users/${encodeURIComponent(username)}/follow`, {
    method: "POST",
  });
  return adaptProfile(data as Dict);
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

/** Active stories, mapped to `KliqStory[]`. */
export async function getStories(): Promise<KliqStory[]> {
  const data = await apiFetch(`/stories`);
  const list: unknown[] = Array.isArray(data)
    ? data
    : ((data as { stories?: unknown[] }).stories ?? []);
  return list.map((s) => adaptStory(s as Dict));
}

/**
 * Create a story. Sends the media file as multipart `media` (supports image and video),
 * or posts a JSON `mediaUrl`. Returns the created `KliqStory`.
 */
export async function createStory(input: NewStoryInput): Promise<KliqStory> {
  let data: unknown;
  if (input.mediaFile) {
    const form = new FormData();
    form.append("media", input.mediaFile);
    if (input.caption) form.append("caption", input.caption);
    data = await apiFetch(`/stories`, { method: "POST", body: form });
  } else if (input.mediaUrl) {
    data = await apiFetch(`/stories`, {
      method: "POST",
      body: JSON.stringify({ mediaUrl: input.mediaUrl, caption: input.caption }),
    });
  } else {
    throw new Error("A media file or mediaUrl is required to create a story");
  }
  const story = (data as { story?: unknown }).story ?? data;
  return adaptStory(story as Dict);
}

/** Mark a story as viewed by the current user. Returns the updated `KliqStory`. */
export async function viewStory(storyId: string): Promise<KliqStory> {
  const data = await apiFetch(`/stories/${encodeURIComponent(storyId)}/view`, {
    method: "POST",
  });
  const story = (data as { story?: unknown }).story ?? data;
  return adaptStory(story as Dict);
}

/** Communities, optionally filtered by category, mapped to `KliqCommunity[]`. */
export async function getCommunities(category?: string): Promise<KliqCommunity[]> {
  const qs = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
  const data = await apiFetch(`/communities${qs}`);
  const list: unknown[] = Array.isArray(data)
    ? data
    : ((data as { communities?: unknown[] }).communities ?? []);
  return list.map((c) => adaptCommunity(c as Dict));
}

/** Toggle join/leave a community. Returns the updated `KliqCommunity`. */
export async function toggleCommunityJoin(slug: string): Promise<KliqCommunity> {
  const data = await apiFetch(`/communities/${encodeURIComponent(slug)}/join`, { method: "POST" });
  return adaptCommunity(data as Dict);
}

/** Posts for a community, mapped to `KliqPost[]`. */
export async function getCommunityPosts(slug: string): Promise<KliqPost[]> {
  const data = await apiFetch(`/communities/${encodeURIComponent(slug)}/posts`);
  const list: unknown[] = Array.isArray(data)
    ? data
    : ((data as { posts?: unknown[] }).posts ?? []);
  return list.map((p) => adaptPost(p as Dict));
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
  getUserPosts,
  createPost,
  getStories,
  createStory,
  viewStory,
  getCommunities,
  toggleCommunityJoin,
  getCommunityPosts,
  getComments,
  addComment,
  followUser,
  unfollowUser,
  toggleFollow,
};

export default kliqApi;
