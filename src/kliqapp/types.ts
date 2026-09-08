/**
 * Kliq365 core social types.
 * These match a typical Express/JSON backend so the feed can be wired to
 * the existing kliq365.com API with no shape changes in the UI layer.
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

export interface KliqReel {
  id: string;
  author: KliqUser;
  videoUrl: string;
  posterUrl?: string | undefined;
  caption: string;
  soundName?: string | undefined;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;
  likedByMe: boolean;
}

export interface KliqMessage {
  id: string;
  conversationId: string;
  author: KliqUser;
  text: string;
  createdAt: string;
  mine: boolean;
}

export interface KliqConversation {
  id: string;
  /** 1:1 uses one participant; groups use many. */
  participants: KliqUser[];
  title?: string | undefined;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  isGroup: boolean;
}

export type KliqNotificationType = "like" | "comment" | "follow" | "mention" | "live";

export interface KliqNotification {
  id: string;
  type: KliqNotificationType;
  actor: KliqUser;
  text: string;
  createdAt: string;
  read: boolean;
  postId?: string | undefined;
}

export interface KliqLiveStream {
  id: string;
  host: KliqUser;
  title: string;
  category: string;
  thumbnailUrl: string;
  viewers: number;
  startedAt: string;
  isLive: boolean;
}

export interface KliqLiveChatMessage {
  id: string;
  streamId: string;
  author: KliqUser;
  text: string;
  createdAt: string;
}

export interface KliqListing {
  id: string;
  seller: KliqUser;
  title: string;
  description: string;
  priceCents: number;
  currency: string;
  imageUrl: string;
  category: string;
  createdAt: string;
  location?: string | undefined;
}

export interface KliqAnalytics {
  followers: number;
  followersChangePct: number;
  impressions: number;
  impressionsChangePct: number;
  engagementRatePct: number;
  engagementChangePct: number;
  earningsCents: number;
  earningsChangePct: number;
  daily: { date: string; views: number; engagement: number }[];
  topPosts: { id: string; text: string; views: number; likes: number }[];
}

export interface KliqAssistantMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export interface KliqModerationResult {
  allowed: boolean;
  severity: "clean" | "warn" | "block";
  reason?: string | undefined;
  categories: string[];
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

export interface KliqTier {
  id: string;
  name: string;
  priceCents: number;
  perks: string[];
  subscribers: number;
  popular: boolean;
  subscribed: boolean;
}

export interface KliqSupporter {
  user: KliqUser;
  totalCents: number;
  since: string;
  tierName: string;
}

export interface KliqPayout {
  id: string;
  label: string;
  amountCents: number;
  date: string;
  status: "paid" | "pending";
}

export interface KliqEarnings {
  balanceCents: number;
  monthCents: number;
  monthChangePct: number;
  tipsCents: number;
  subsCents: number;
  salesCents: number;
  payoutDate: string;
  supporters: KliqSupporter[];
  payouts: KliqPayout[];
}

/* ---------------- KliqTube (long-form video) ---------------- */

export type KliqVideoStatus = "processing" | "ready" | "failed";
export type KliqVideoVisibility = "public" | "unlisted" | "private";

export interface KliqVideo {
  id: string;
  author: KliqUser;
  title: string;
  description: string;
  /** HLS manifest (.m3u8) from the video host; falls back to mp4Url. */
  hlsUrl?: string | undefined;
  mp4Url?: string | undefined;
  posterUrl?: string | undefined;
  durationSeconds: number;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  likedByMe: boolean;
  status: KliqVideoStatus;
  visibility: KliqVideoVisibility;
}

export interface KliqVideoComment {
  id: string;
  videoId: string;
  author: KliqUser;
  text: string;
  createdAt: string;
  likesCount: number;
}

export interface KliqChannel extends KliqUser {
  subscribersCount: number;
  videosCount: number;
  totalViews: number;
  subscribed: boolean;
  bannerUrl?: string | undefined;
}

/** Direct-to-host upload ticket returned by the backend. */
export interface KliqUploadTicket {
  videoId: string;
  uploadId: string;
  /** Signed URL the browser PUTs the file straight to (Mux / Cloudflare Stream). */
  uploadUrl: string;
}

export interface NewVideoInput {
  title: string;
  description: string;
  visibility: KliqVideoVisibility;
  file: File;
}

/* ---------------- Dating ---------------- */

export interface KliqDatingProfile {
  user: KliqUser;
  age: number;
  location: string;
  bio: string;
  photos: string[];
  interests: string[];
  distanceMiles: number;
  lookingFor: string;
  verified: boolean;
  /** Server-computed match score (shared interests + activity). */
  compatibilityPct?: number | undefined;
}

export interface KliqDatingPrefs {
  minAge: number;
  maxAge: number;
  maxDistanceMiles: number;
  showMe: "everyone" | "women" | "men";
}

export type KliqSwipeDirection = "like" | "pass";

export interface KliqMatch {
  id: string;
  user: KliqUser;
  photoUrl?: string | undefined;
  matchedAt: string;
  lastMessage?: string | undefined;
  lastMessageAt?: string | undefined;
  unreadCount: number;
}

export interface KliqSwipeResult {
  direction: KliqSwipeDirection;
  /** Present when the like was mutual. */
  match?: KliqMatch | undefined;
}

export interface KliqMatchMessage {
  id: string;
  matchId: string;
  author: KliqUser;
  text: string;
  createdAt: string;
  mine: boolean;
}

/* ---------------- Radio ---------------- */

export interface KliqTrack {
  id: string;
  title: string;
  artist: string;
  durationSeconds: number;
  artworkUrl?: string | undefined;
  /** Direct audio URL (creator-owned or licensed). */
  audioUrl: string;
}

export interface KliqStation {
  id: string;
  slug: string;
  name: string;
  description: string;
  genre: string;
  coverUrl: string;
  /** Live stream URL (HLS/MP3 icecast-style) — empty for playlist-only stations. */
  streamUrl?: string | undefined;
  listeners: number;
  isLive: boolean;
  following: boolean;
  host?: KliqUser | undefined;
  currentTrack?: KliqTrack | undefined;
}

/* ---------------- Games ---------------- */

export interface KliqGame {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverUrl: string;
  category: string;
  playersCount: number;
  myBestScore?: number | undefined;
}

export interface KliqLeaderboardEntry {
  rank: number;
  user: KliqUser;
  score: number;
  me: boolean;
}

export type KliqChallengeStatus = "pending" | "accepted" | "completed" | "declined";

export interface KliqChallenge {
  id: string;
  game: KliqGame;
  from: KliqUser;
  to: KliqUser;
  status: KliqChallengeStatus;
  fromScore?: number | undefined;
  toScore?: number | undefined;
  createdAt: string;
}

/* ---------------- Events & ticketing ---------------- */

export interface KliqTicketType {
  id: string;
  name: string;
  priceCents: number;
  remaining: number;
}

export interface KliqEvent {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverUrl: string;
  startsAt: string;
  endsAt?: string | undefined;
  venue: string;
  city: string;
  isOnline: boolean;
  category: string;
  currency: string;
  attendeesCount: number;
  capacity: number;
  host: KliqUser;
  rsvped: boolean;
  ticketTypes: KliqTicketType[];
}

export interface KliqTicket {
  id: string;
  eventId: string;
  eventTitle: string;
  ticketTypeName: string;
  code: string;
  purchasedAt: string;
}

/* ---------------- Jobs & creator collabs ---------------- */

export type KliqJobType = "Full-time" | "Contract" | "Paid gig" | "Collab";

export interface KliqJob {
  id: string;
  slug: string;
  title: string;
  org: string;
  orgLogoUrl?: string | undefined;
  type: KliqJobType;
  location: string;
  remote: boolean;
  payRange: string;
  tags: string[];
  description: string;
  postedAt: string;
  applied: boolean;
  poster: KliqUser;
}

/* ---------------- Polls & Q&A ---------------- */

export interface KliqPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface KliqPoll {
  id: string;
  author: KliqUser;
  question: string;
  options: KliqPollOption[];
  totalVotes: number;
  endsAt: string;
  createdAt: string;
  myVoteOptionId?: string | undefined;
}

export interface KliqQuestion {
  id: string;
  author: KliqUser;
  text: string;
  createdAt: string;
  answer?: string | undefined;
  answeredAt?: string | undefined;
  upvotes: number;
  upvotedByMe: boolean;
}

/* ---------------- Verification & trust ---------------- */

export type KliqTrustLevel = "none" | "basic" | "verified" | "official";

export interface KliqTrustCheck {
  id: string;
  label: string;
  description: string;
  done: boolean;
}

export interface KliqTrust {
  level: KliqTrustLevel;
  score: number;
  checks: KliqTrustCheck[];
  pendingReview: boolean;
}

/* ---------------- Advanced search ---------------- */

export type KliqSearchType = "all" | "people" | "posts" | "videos" | "kliqs" | "tags";
export type KliqSearchSort = "top" | "recent";

export interface KliqSearchFilters {
  query: string;
  type: KliqSearchType;
  sort: KliqSearchSort;
  /** days back; 0 = any time */
  within: number;
}

export interface KliqTagResult {
  tag: string;
  postsCount: number;
}

export interface KliqSearchResults {
  people: KliqProfile[];
  posts: KliqPost[];
  videos: KliqVideo[];
  kliqs: KliqCommunity[];
  tags: KliqTagResult[];
}

/* ---------------- Badges, achievements & levels ---------------- */

export type KliqBadgeTier = "bronze" | "silver" | "gold" | "legend";

export interface KliqBadge {
  id: string;
  name: string;
  description: string;
  tier: KliqBadgeTier;
  progress: number;
  goal: number;
  earnedAt?: string | undefined;
}

export interface KliqLevel {
  level: number;
  title: string;
  xp: number;
  xpToNext: number;
}

export interface KliqAchievements {
  level: KliqLevel;
  badges: KliqBadge[];
  streakDays: number;
}

/* ---------------- Camera effects ---------------- */

export interface KliqEffect {
  id: string;
  name: string;
  /** CSS filter string applied to the live camera preview and capture. */
  cssFilter: string;
  /** Optional gradient overlay rendered on top of the frame. */
  overlay?: string | undefined;
}

/* ---------------- News & announcements ---------------- */

export interface KliqAnnouncement {
  id: string;
  title: string;
  body: string;
  category: string;
  coverUrl?: string | undefined;
  publishedAt: string;
  pinned: boolean;
  author: KliqUser;
  readByMe: boolean;
}
