/**
 * Pure adapters between the KLIQ365 backend wire format and the client-facing
 * KLIQ domain models (see `src/types/kliq.ts`).
 *
 * These functions are intentionally free of any I/O or framework imports so
 * they can be unit-tested in isolation against real backend responses.
 *
 * Backend reference shapes (from `backend/server.js`):
 *   user: { id, email, name, username, full_name, avatar, role, verified,
 *           created_at, followers?, following?, bio? }
 *   post: { id, content, media: string[], visibility, created_at,
 *           author_id, author_name, author_username, author_avatar,
 *           author_verified }
 *
 * The backend does not yet track likes/comments/shares on the post record, so
 * those counts default to 0 (and `likedByMe` to false) unless the payload
 * already provides them under a camelCase or snake_case key.
 */

import type {
  KliqComment,
  KliqCommunity,
  KliqPost,
  KliqProfile,
  KliqStory,
  KliqUser,
  KliqVideo,
  KliqVideoComment,
  NewPostInput,
} from "@/types/kliq";

type Dict = Record<string, unknown>;

function asString(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function asNumber(...values: unknown[]): number {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function asBool(...values: unknown[]): boolean {
  for (const value of values) {
    if (value === null || value === undefined) continue;
    return Boolean(value);
  }
  return false;
}

const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v|ogv|avi|mkv)(\?|#|$)/i;

/** Best-effort media-type inference from a URL or explicit type hint. */
export function inferMediaType(
  url: string | null | undefined,
  hint?: unknown,
): "image" | "video" | undefined {
  const h = typeof hint === "string" ? hint.toLowerCase() : "";
  if (h.startsWith("video")) return "video";
  if (h.startsWith("image")) return "image";
  if (!url) return undefined;
  return VIDEO_EXTENSIONS.test(url) ? "video" : "image";
}

/** Normalize a single media entry (string URL or { url, type } object). */
function normalizeMedia(
  media: unknown,
): { url: string | undefined; type: "image" | "video" | undefined } {
  const first = Array.isArray(media) ? media[0] : media;
  if (!first) return { url: undefined, type: undefined };
  if (typeof first === "string") {
    return { url: first, type: inferMediaType(first) };
  }
  if (typeof first === "object") {
    const obj = first as Dict;
    const url = asString(obj.url ?? obj.src ?? obj.uri) || undefined;
    const type = inferMediaType(url, obj.type ?? obj.mediaType);
    return { url, type };
  }
  return { url: undefined, type: undefined };
}

/** Map a backend user record to a `KliqUser`. */
export function adaptUser(raw: Dict | null | undefined): KliqUser {
  const u = (raw ?? {}) as Dict;
  const username = asString(u.username || u.handle);
  const displayName =
    asString(u.name || u.full_name || u.displayName || username) || username;
  const user: KliqUser = {
    id: asString(u.id ?? u._id),
    username,
    displayName,
    verified: asBool(u.verified),
    followersCount: asNumber(u.followersCount, u.followers_count, u.followers),
    followingCount: asNumber(u.followingCount, u.following_count, u.following),
  };
  const avatarUrl = asString(u.avatarUrl ?? u.avatar) || undefined;
  if (avatarUrl) user.avatarUrl = avatarUrl;
  const bio = asString(u.bio) || undefined;
  if (bio) user.bio = bio;
  return user;
}

/** Map a backend profile record (`GET /api/users/:username`) to a `KliqProfile`. */
export function adaptProfile(raw: Dict | null | undefined): KliqProfile {
  const p = (raw ?? {}) as Dict;
  return {
    ...adaptUser(p),
    followersCount: asNumber(p.followersCount, p.followers_count, p.followers),
    followingCount: asNumber(p.followingCount, p.following_count, p.following),
    postsCount: asNumber(p.postsCount, p.posts_count, p.posts),
    isFollowing: asBool(p.isFollowing, p.is_following, p.following_by_me),
  };
}

/** Build a `KliqUser` from the flattened `author_*` fields on a post. */
function adaptAuthorFromPost(p: Dict): KliqUser {
  if (p.author && typeof p.author === "object") {
    return adaptUser(p.author as Dict);
  }
  const username = asString(p.author_username);
  return adaptUser({
    id: p.author_id,
    username,
    name: p.author_name,
    avatar: p.author_avatar,
    verified: p.author_verified,
  });
}

/** Map a backend post record to a `KliqPost`. */
export function adaptPost(raw: Dict | null | undefined): KliqPost {
  const p = (raw ?? {}) as Dict;
  const { url, type } = normalizeMedia(p.media ?? p.mediaUrl);
  const post: KliqPost = {
    id: asString(p.id ?? p._id),
    author: adaptAuthorFromPost(p),
    text: asString(p.text ?? p.content),
    createdAt: asString(p.createdAt ?? p.created_at),
    likesCount: asNumber(p.likesCount, p.likes_count, p.likes),
    commentsCount: asNumber(p.commentsCount, p.comments_count, p.comments),
    sharesCount: asNumber(p.sharesCount, p.shares_count, p.shares),
    likedByMe: asBool(p.likedByMe, p.liked_by_me),
  };
  if (url) {
    post.mediaUrl = url;
    post.mediaType = type;
  }
  return post;
}

/** Map a backend story record to a `KliqStory`. */
export function adaptStory(raw: Dict | null | undefined): KliqStory {
  const s = (raw ?? {}) as Dict;
  const mediaUrl = asString(s.mediaUrl ?? s.media_url ?? s.media);
  const typeHint = s.mediaType ?? s.media_type;
  const mediaType = inferMediaType(mediaUrl, typeHint) ?? "image";
  const story: KliqStory = {
    id: asString(s.id ?? s._id),
    author: adaptAuthorFromPost(s),
    mediaUrl,
    mediaType,
    createdAt: asString(s.createdAt ?? s.created_at),
    expiresAt: asString(s.expiresAt ?? s.expires_at),
    viewedByMe: asBool(s.viewedByMe, s.viewed_by_me),
  };
  const caption = asString(s.caption) || undefined;
  if (caption) story.caption = caption;
  return story;
}

/** Map a backend video record to a `KliqVideo` (backend already returns camelCase). */
export function adaptVideo(raw: Dict | null | undefined): KliqVideo {
  const v = (raw ?? {}) as Dict;
  const ch = (v.channel ?? {}) as Dict;
  const status = asString(v.status) as KliqVideo["status"];
  return {
    id: asString(v.id ?? v._id),
    title: asString(v.title),
    description: asString(v.description),
    status: status === "ready" || status === "errored" ? status : "uploading",
    playbackId: (asString(v.playbackId ?? v.playback_id) || null) as string | null,
    hlsUrl: (asString(v.hlsUrl) || null) as string | null,
    thumbnailUrl: (asString(v.thumbnailUrl ?? v.thumbnail_url) || null) as string | null,
    durationSec: asNumber(v.durationSec, v.duration),
    views: asNumber(v.views),
    createdAt: asString(v.createdAt ?? v.created_at),
    channel: {
      username: asString(ch.username),
      displayName: asString(ch.displayName || ch.username),
      avatarUrl: asString(ch.avatarUrl ?? ch.avatar) || undefined,
      subscriberCount: asNumber(ch.subscriberCount, ch.subscriber_count),
      subscribed: asBool(ch.subscribed),
    },
    likesCount: asNumber(v.likesCount, v.likes_count),
    commentsCount: asNumber(v.commentsCount, v.comments_count),
    likedByMe: asBool(v.likedByMe, v.liked_by_me),
  };
}

/** Map a backend video comment to a `KliqVideoComment`. */
export function adaptVideoComment(raw: Dict | null | undefined): KliqVideoComment {
  const c = (raw ?? {}) as Dict;
  return {
    id: asString(c.id ?? c._id),
    videoId: asString(c.videoId ?? c.video_id),
    text: asString(c.text ?? c.content),
    author: adaptUser((c.author ?? {}) as Dict),
    createdAt: asString(c.createdAt ?? c.created_at),
  };
}

/** Map a backend community record to a `KliqCommunity`. */
export function adaptCommunity(raw: Dict | null | undefined): KliqCommunity {
  const c = (raw ?? {}) as Dict;
  const moderators = Array.isArray(c.moderators) ? c.moderators : [];
  return {
    id: asString(c.id ?? c._id),
    slug: asString(c.slug),
    name: asString(c.name),
    description: asString(c.description),
    category: asString(c.category) || "General",
    coverUrl: asString(c.coverUrl ?? c.cover_url),
    membersCount: asNumber(c.membersCount, c.members_count),
    postsToday: asNumber(c.postsToday, c.posts_today),
    isPrivate: asBool(c.isPrivate, c.is_private),
    joined: asBool(c.joined),
    moderators: moderators.map((m) => adaptUser(m as Dict)),
  };
}

/** Map a backend comment record to a `KliqComment`. */
export function adaptComment(raw: Dict | null | undefined): KliqComment {
  const c = (raw ?? {}) as Dict;
  return {
    id: asString(c.id ?? c._id),
    postId: asString(c.postId ?? c.post_id),
    author: adaptAuthorFromPost(c),
    text: asString(c.text ?? c.content),
    createdAt: asString(c.createdAt ?? c.created_at),
    likesCount: asNumber(c.likesCount, c.likes_count, c.likes),
  };
}

/** Translate a `NewPostInput` (plus any uploaded media URL) to the backend create payload. */
export function toCreatePostPayload(
  input: NewPostInput,
  mediaUrl?: string | null,
): { content: string; media: string[]; visibility: string } {
  return {
    content: input.text ?? "",
    media: mediaUrl ? [mediaUrl] : [],
    visibility: "public",
  };
}
