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
  KliqGame,
  KliqGameChallenge,
  KliqLeaderboard,
  KliqLeaderboardEntry,
  KliqPost,
  KliqProfile,
  KliqRadioStation,
  KliqStory,
  KliqUser,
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

/** Map a backend radio-station record to a `KliqRadioStation`. */
export function adaptRadioStation(raw: Dict | null | undefined): KliqRadioStation {
  const s = (raw ?? {}) as Dict;
  return {
    id: asString(s.id ?? s._id),
    name: asString(s.name),
    genre: asString(s.genre) || "General",
    description: asString(s.description),
    coverUrl: asString(s.coverUrl ?? s.cover_url),
    streamUrl: asString(s.streamUrl ?? s.stream_url),
    owner: adaptUser((s.owner ?? {}) as Dict),
    followersCount: asNumber(s.followersCount, s.followers_count),
    listeners: asNumber(s.listeners),
    following: asBool(s.following),
    createdAt: asString(s.createdAt ?? s.created_at),
  };
}

/** Map a backend game-hub record to a `KliqGame`. */
export function adaptGame(raw: Dict | null | undefined): KliqGame {
  const g = (raw ?? {}) as Dict;
  return {
    id: asString(g.id ?? g._id),
    slug: asString(g.slug),
    title: asString(g.title ?? g.name),
    category: asString(g.category) || "General",
    coverUrl: asString(g.coverUrl ?? g.cover_url),
  };
}

/** Map a backend leaderboard row to a `KliqLeaderboardEntry`. */
export function adaptLeaderboardEntry(raw: Dict | null | undefined): KliqLeaderboardEntry {
  const e = (raw ?? {}) as Dict;
  const entry: KliqLeaderboardEntry = {
    rank: asNumber(e.rank),
    userId: asString(e.userId ?? e.user_id),
    username: asString(e.username),
    displayName: asString(e.displayName ?? e.display_name ?? e.username),
    score: asNumber(e.score, e.best_score),
    isMe: asBool(e.isMe, e.is_me),
  };
  const avatarUrl = asString(e.avatarUrl ?? e.avatar) || undefined;
  if (avatarUrl) entry.avatarUrl = avatarUrl;
  return entry;
}

/** Map a backend leaderboard payload (`{ entries, me }`) to a `KliqLeaderboard`. */
export function adaptLeaderboard(raw: Dict | null | undefined): KliqLeaderboard {
  const l = (raw ?? {}) as Dict;
  const entries = Array.isArray(l.entries) ? l.entries : [];
  return {
    entries: entries.map((e) => adaptLeaderboardEntry(e as Dict)),
    me: l.me ? adaptLeaderboardEntry(l.me as Dict) : null,
  };
}

/** Map a backend challenge record to a `KliqGameChallenge`. */
export function adaptGameChallenge(raw: Dict | null | undefined): KliqGameChallenge {
  const c = (raw ?? {}) as Dict;
  const statusRaw = asString(c.status) || "pending";
  const status: KliqGameChallenge["status"] =
    statusRaw === "accepted" || statusRaw === "declined" ? statusRaw : "pending";
  return {
    id: asString(c.id ?? c._id),
    slug: asString(c.slug),
    gameTitle: asString(c.gameTitle ?? c.game_title),
    status,
    from: adaptUser((c.from ?? {}) as Dict),
    to: adaptUser((c.to ?? {}) as Dict),
    createdAt: asString(c.createdAt ?? c.created_at),
    updatedAt: asString(c.updatedAt ?? c.updated_at ?? c.created_at),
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
