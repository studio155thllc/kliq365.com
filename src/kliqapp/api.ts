/**
 * Kliq365 API adapter.
 *
 * HOW THIS STAYS BACKEND-AGNOSTIC (no vendor lock-in):
 * This file is the ONLY place the feed talks to a backend. To use the
 * existing kliq365.com Express/Railway API, set `VITE_KLIQ_API_URL`
 * (e.g. https://api.kliq365.com) and the adapter switches from the local
 * demo store to real HTTP calls against:
 *
 *   GET    /api/feed                      -> KliqPost[]
 *   POST   /api/posts                     -> create post (multipart)
 *   POST   /api/posts/:id/like            -> toggle like
 *   POST   /api/posts/:id/comments        -> add comment
 *
 * It expects a JWT in localStorage under "kliq365_token" (the same key the
 * live app already uses for its session token).
 */
import type {
  KliqAnalytics,
  KliqAssistantMessage,
  KliqChallenge,
  KliqComment,
  KliqCommunity,
  KliqConversation,
  KliqDatingPrefs,
  KliqDatingProfile,
  KliqEarnings,
  KliqGame,
  KliqLeaderboardEntry,
  KliqListing,
  KliqLiveChatMessage,
  KliqLiveStream,
  KliqMatch,
  KliqMatchMessage,
  KliqMessage,
  KliqModerationResult,
  KliqNotification,
  KliqPost,
  KliqProfile,
  KliqReel,
  KliqStation,
  KliqStory,
  KliqSwipeDirection,
  KliqSwipeResult,
  KliqTier,
  KliqVideo,
  KliqVideoComment,
  KliqChannel,
  KliqUploadTicket,
  NewVideoInput,
  NewPostInput,
  KliqAchievements,
  KliqAnnouncement,
  KliqEffect,
  KliqEvent,
  KliqJob,
  KliqPoll,
  KliqQuestion,
  KliqSearchFilters,
  KliqSearchResults,
  KliqTicket,
  KliqTrust,
} from "./types";
import {
  demoAnalytics,
  demoChallenges,
  demoComments,
  demoCommunities,
  demoConversations,
  demoDatingDeck,
  demoDatingPrefs,
  demoEarnings,
  demoGames,
  demoLeaderboards,
  demoListings,
  demoLiveChat,
  demoMatches,
  demoMatchMessages,
  demoMessages,
  demoNotifications,
  demoPosts,
  demoProfiles,
  demoReels,
  demoStations,
  demoStories,
  demoStreams,
  demoTiers,
  demoVideos,
  demoVideoComments,
  demoChannels,
  demoAchievements,
  demoAnnouncements,
  demoEffects,
  demoEvents,
  demoJobs,
  demoPolls,
  demoQuestions,
  demoTickets,
  demoTrust,
} from "./demo-data";

const API_URL = (import.meta.env["VITE_KLIQ_API_URL"] as string | undefined) ?? "";

const TOKEN_KEY = "kliq365_token";

function authHeaders(): HeadersInit {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`Kliq365 API ${res.status}: ${path}`);
  return (await res.json()) as T;
}

/* ---------- Local demo store (used when no API URL is configured) ---------- */

const demoStore = {
  posts: [...demoPosts],
  comments: [...demoComments],
  stories: [...demoStories],
  reels: [...demoReels],
  conversations: [...demoConversations],
  messages: [...demoMessages],
  notifications: [...demoNotifications],
  streams: [...demoStreams],
  liveChat: [...demoLiveChat],
  listings: [...demoListings],
  communities: [...demoCommunities],
  videos: [...demoVideos],
  videoComments: [...demoVideoComments],
  channels: [...demoChannels],
  datingDeck: [...demoDatingDeck],
  datingSwiped: new Set<string>(),
  myDatingProfile: null as KliqDatingProfile | null,
  datingPrefs: { ...demoDatingPrefs },
  matches: [...demoMatches],
  matchMessages: [...demoMatchMessages],
  stations: [...demoStations],
  games: [...demoGames],
  challenges: [...demoChallenges],
  events: [...demoEvents],
  tickets: [...demoTickets],
  jobs: [...demoJobs],
  polls: [...demoPolls],
  questions: [...demoQuestions],
  trust: { ...demoTrust, checks: demoTrust.checks.map((c) => ({ ...c })) },
  achievements: {
    ...demoAchievements,
    badges: demoAchievements.badges.map((b) => ({ ...b })),
  },
  announcements: [...demoAnnouncements],
};

const me = { id: "me", username: "you", displayName: "You", verified: true };

function delay(ms = 200) {
  return new Promise((r) => setTimeout(r, ms));
}

export const kliqApi = {
  async getFeed(): Promise<KliqPost[]> {
    if (API_URL) {
      // The backend paginated feed returns { posts, items, nextCursor };
      // tolerate a bare array too.
      const res = await http<KliqPost[] | { posts?: KliqPost[]; items?: KliqPost[] }>("/api/feed");
      return Array.isArray(res) ? res : (res.posts ?? res.items ?? []);
    }
    await delay();
    return demoStore.posts;
  },

  async createPost(input: NewPostInput): Promise<KliqPost> {
    if (API_URL) {
      const form = new FormData();
      form.append("text", input.text);
      if (input.mediaFile) form.append("media", input.mediaFile);
      return http<KliqPost>("/api/posts", { method: "POST", body: form });
    }
    await delay();
    const post: KliqPost = {
      id: `local-${Date.now()}`,
      author: {
        id: "me",
        username: "you",
        displayName: "You",
        verified: true,
      },
      text: input.text,
      mediaUrl: input.mediaFile ? URL.createObjectURL(input.mediaFile) : undefined,
      mediaType: input.mediaFile
        ? input.mediaFile.type.startsWith("video")
          ? "video"
          : "image"
        : undefined,
      createdAt: new Date().toISOString(),
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      likedByMe: false,
    };
    demoStore.posts = [post, ...demoStore.posts];
    return post;
  },

  async toggleLike(postId: string): Promise<KliqPost> {
    if (API_URL) {
      return http<KliqPost>(`/api/posts/${postId}/like`, { method: "POST" });
    }
    await delay(80);
    demoStore.posts = demoStore.posts.map((p) =>
      p.id === postId
        ? {
            ...p,
            likedByMe: !p.likedByMe,
            likesCount: p.likesCount + (p.likedByMe ? -1 : 1),
          }
        : p,
    );
    return demoStore.posts.find((p) => p.id === postId)!;
  },

  async getComments(postId: string): Promise<KliqComment[]> {
    if (API_URL) {
      const res = await http<KliqComment[] | { comments?: KliqComment[]; items?: KliqComment[] }>(
        `/api/posts/${postId}/comments`,
      );
      return Array.isArray(res) ? res : (res.comments ?? res.items ?? []);
    }
    await delay(120);
    return demoStore.comments.filter((c) => c.postId === postId);
  },

  async addComment(postId: string, text: string): Promise<KliqComment> {
    if (API_URL) {
      const res = await http<KliqComment | { comment?: KliqComment }>(
        `/api/posts/${postId}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        },
      );
      return (res as { comment?: KliqComment }).comment ?? (res as KliqComment);
    }
    await delay(120);
    const comment: KliqComment = {
      id: `c-${Date.now()}`,
      postId,
      author: { id: "me", username: "you", displayName: "You", verified: true },
      text,
      createdAt: new Date().toISOString(),
      likesCount: 0,
    };
    demoStore.comments = [...demoStore.comments, comment];
    demoStore.posts = demoStore.posts.map((p) =>
      p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p,
    );
    return comment;
  },

  async getProfile(username: string): Promise<KliqProfile> {
    if (API_URL) return http<KliqProfile>(`/api/users/${username}`);
    await delay(150);
    const profile = demoProfiles.find((p) => p.username === username);
    if (!profile) throw new Error(`Profile not found: ${username}`);
    return profile;
  },

  async getUserPosts(username: string): Promise<KliqPost[]> {
    if (API_URL) return http<KliqPost[]>(`/api/users/${username}/posts`);
    await delay(150);
    return demoStore.posts.filter((p) => p.author.username === username);
  },

  async toggleFollow(username: string): Promise<KliqProfile> {
    if (API_URL) return http<KliqProfile>(`/api/users/${username}/follow`, { method: "POST" });
    await delay(120);
    const idx = demoProfiles.findIndex((p) => p.username === username);
    if (idx === -1) throw new Error(`Profile not found: ${username}`);
    const current = demoProfiles[idx]!;
    const next: KliqProfile = {
      ...current,
      isFollowing: !current.isFollowing,
      followersCount: current.followersCount + (current.isFollowing ? -1 : 1),
    };
    demoProfiles[idx] = next;
    return next;
  },

  /** Active (non-expired) stories, newest first. Expected backend route: GET /api/stories */
  async getStories(): Promise<KliqStory[]> {
    if (API_URL) return http<KliqStory[]>("/api/stories");
    await delay(120);
    const nowTs = Date.now();
    return demoStore.stories.filter((s) => new Date(s.expiresAt).getTime() > nowTs);
  },

  /** Mark a story as viewed. Expected backend route: POST /api/stories/:id/view */
  async markStoryViewed(storyId: string): Promise<void> {
    if (API_URL) {
      await http<unknown>(`/api/stories/${storyId}/view`, { method: "POST" });
      return;
    }
    demoStore.stories = demoStore.stories.map((s) =>
      s.id === storyId ? { ...s, viewedByMe: true } : s,
    );
  },

  /** Post a new story (24h). Expected backend route: POST /api/stories (multipart) */
  async createStory(mediaFile: File, caption?: string): Promise<KliqStory> {
    if (API_URL) {
      const form = new FormData();
      form.append("media", mediaFile);
      if (caption) form.append("caption", caption);
      return http<KliqStory>("/api/stories", { method: "POST", body: form });
    }
    await delay();
    const story: KliqStory = {
      id: `story-${Date.now()}`,
      author: { id: "me", username: "you", displayName: "You", verified: true },
      mediaUrl: URL.createObjectURL(mediaFile),
      mediaType: mediaFile.type.startsWith("video") ? "video" : "image",
      caption,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60_000).toISOString(),
      viewedByMe: true,
    };
    demoStore.stories = [story, ...demoStore.stories];
    return story;
  },
  /* ---------------- Reels — GET /api/reels, POST /api/reels/:id/like ---------------- */

  async getReels(): Promise<KliqReel[]> {
    if (API_URL) return http<KliqReel[]>("/api/reels");
    await delay(150);
    return demoStore.reels;
  },

  async toggleReelLike(reelId: string): Promise<KliqReel> {
    if (API_URL) return http<KliqReel>(`/api/reels/${reelId}/like`, { method: "POST" });
    await delay(60);
    demoStore.reels = demoStore.reels.map((r) =>
      r.id === reelId
        ? { ...r, likedByMe: !r.likedByMe, likesCount: r.likesCount + (r.likedByMe ? -1 : 1) }
        : r,
    );
    return demoStore.reels.find((r) => r.id === reelId)!;
  },

  /* ---------------- Messaging — /api/conversations ---------------- */

  async getConversations(): Promise<KliqConversation[]> {
    if (API_URL) return http<KliqConversation[]>("/api/conversations");
    await delay(120);
    return demoStore.conversations;
  },

  async getMessages(conversationId: string): Promise<KliqMessage[]> {
    if (API_URL) return http<KliqMessage[]>(`/api/conversations/${conversationId}/messages`);
    await delay(120);
    return demoStore.messages.filter((m) => m.conversationId === conversationId);
  },

  async sendMessage(conversationId: string, text: string): Promise<KliqMessage> {
    if (API_URL) {
      return http<KliqMessage>(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    }
    await delay(80);
    const msg: KliqMessage = {
      id: `m-${Date.now()}`,
      conversationId,
      author: me,
      text,
      createdAt: new Date().toISOString(),
      mine: true,
    };
    demoStore.messages = [...demoStore.messages, msg];
    demoStore.conversations = demoStore.conversations.map((c) =>
      c.id === conversationId ? { ...c, lastMessage: text, lastMessageAt: msg.createdAt } : c,
    );
    return msg;
  },

  async markConversationRead(conversationId: string): Promise<void> {
    if (API_URL) {
      await http<unknown>(`/api/conversations/${conversationId}/read`, { method: "POST" });
      return;
    }
    demoStore.conversations = demoStore.conversations.map((c) =>
      c.id === conversationId ? { ...c, unreadCount: 0 } : c,
    );
  },

  /* ---------------- Notifications — /api/notifications ---------------- */

  async getNotifications(): Promise<KliqNotification[]> {
    if (API_URL) return http<KliqNotification[]>("/api/notifications");
    await delay(120);
    return demoStore.notifications;
  },

  async markAllNotificationsRead(): Promise<void> {
    if (API_URL) {
      await http<unknown>("/api/notifications/read-all", { method: "POST" });
      return;
    }
    demoStore.notifications = demoStore.notifications.map((n) => ({ ...n, read: true }));
  },

  /**
   * Register a Web Push subscription. Expected backend route:
   * POST /api/push/subscribe  { subscription }
   */
  async registerPushSubscription(subscription: unknown): Promise<void> {
    if (API_URL) {
      await http<unknown>("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription }),
      });
    }
  },

  /* ---------------- Explore — GET /api/explore ---------------- */

  async getExplore(query?: string): Promise<KliqPost[]> {
    if (API_URL) {
      const qs = query ? `?q=${encodeURIComponent(query)}` : "";
      return http<KliqPost[]>(`/api/explore${qs}`);
    }
    await delay(140);
    const all = [...demoStore.posts].sort(
      (a, b) => b.likesCount + b.commentsCount - (a.likesCount + a.commentsCount),
    );
    if (!query) return all;
    const q = query.toLowerCase().replace(/^#/, "");
    return all.filter(
      (p) => p.text.toLowerCase().includes(q) || p.author.username.toLowerCase().includes(q),
    );
  },

  /* ---------------- Live — /api/live ---------------- */

  async getStreams(): Promise<KliqLiveStream[]> {
    if (API_URL) return http<KliqLiveStream[]>("/api/live");
    await delay(130);
    return demoStore.streams.filter((s) => s.isLive);
  },

  async getLiveChat(streamId: string): Promise<KliqLiveChatMessage[]> {
    if (API_URL) return http<KliqLiveChatMessage[]>(`/api/live/${streamId}/chat`);
    await delay(80);
    return demoStore.liveChat.filter((m) => m.streamId === streamId);
  },

  async sendLiveChat(streamId: string, text: string): Promise<KliqLiveChatMessage> {
    if (API_URL) {
      return http<KliqLiveChatMessage>(`/api/live/${streamId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    }
    await delay(60);
    const msg: KliqLiveChatMessage = {
      id: `lc-${Date.now()}`,
      streamId,
      author: me,
      text,
      createdAt: new Date().toISOString(),
    };
    demoStore.liveChat = [...demoStore.liveChat, msg];
    return msg;
  },

  /* ---------------- Marketplace — /api/listings ---------------- */

  async getListings(category?: string): Promise<KliqListing[]> {
    if (API_URL) {
      const qs = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
      return http<KliqListing[]>(`/api/listings${qs}`);
    }
    await delay(140);
    return category && category !== "All"
      ? demoStore.listings.filter((l) => l.category === category)
      : demoStore.listings;
  },

  /* ---------------- Communities (Kliqs) — /api/communities ---------------- */

  async getCommunities(category?: string): Promise<KliqCommunity[]> {
    if (API_URL) {
      const qs = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
      return http<KliqCommunity[]>(`/api/communities${qs}`);
    }
    await delay(140);
    return category && category !== "All"
      ? demoStore.communities.filter((c) => c.category === category)
      : demoStore.communities;
  },

  async toggleCommunityJoin(slug: string): Promise<KliqCommunity> {
    if (API_URL) return http<KliqCommunity>(`/api/communities/${slug}/join`, { method: "POST" });
    await delay(100);
    demoStore.communities = demoStore.communities.map((c) =>
      c.slug === slug
        ? { ...c, joined: !c.joined, membersCount: c.membersCount + (c.joined ? -1 : 1) }
        : c,
    );
    return demoStore.communities.find((c) => c.slug === slug)!;
  },

  async getCommunityPosts(slug: string): Promise<KliqPost[]> {
    if (API_URL) return http<KliqPost[]>(`/api/communities/${slug}/posts`);
    await delay(150);
    const seed = demoStore.communities.findIndex((c) => c.slug === slug);
    return demoStore.posts.filter((_, i) => i % 2 === (seed < 0 ? 0 : seed % 2));
  },

  /* ---------------- Analytics — GET /api/analytics ---------------- */

  async getAnalytics(): Promise<KliqAnalytics> {
    if (API_URL) return http<KliqAnalytics>("/api/analytics");
    await delay(180);
    return demoAnalytics;
  },

  /* ---------------- AI — /api/ai ---------------- */

  /** Content moderation before publishing. Expected route: POST /api/ai/moderate { text } */
  async moderateText(text: string): Promise<KliqModerationResult> {
    if (API_URL) {
      return http<KliqModerationResult>("/api/ai/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    }
    await delay(120);
    const lower = text.toLowerCase();
    const blocked = ["kill yourself", "hate speech", "scam link"];
    const warned = ["stupid", "idiot", "trash"];
    const hitBlock = blocked.filter((w) => lower.includes(w));
    const hitWarn = warned.filter((w) => lower.includes(w));
    if (hitBlock.length) {
      return {
        allowed: false,
        severity: "block",
        reason: "This post breaks the community guidelines.",
        categories: hitBlock,
      };
    }
    if (hitWarn.length) {
      return {
        allowed: true,
        severity: "warn",
        reason: "This may read as harsh — consider rephrasing.",
        categories: hitWarn,
      };
    }
    return { allowed: true, severity: "clean", categories: [] };
  },

  /** Creator assistant. Expected route: POST /api/ai/assistant { messages } */
  async askAssistant(messages: KliqAssistantMessage[]): Promise<string> {
    if (API_URL) {
      const res = await http<{ reply: string }>("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
      });
      return res.reply;
    }
    await delay(500);
    const last = messages[messages.length - 1]?.text.toLowerCase() ?? "";
    if (last.includes("caption"))
      return "Try: \"Golden hour never asks for permission ✨\" — then 3 niche hashtags and one broad one. Short first line, hook in the first 5 words.";
    if (last.includes("hashtag"))
      return "Mix sizes: 2 large (#creator, #reels), 3 mid (#nycphotography), 2 small/niche (#155thstudio). Rotate weekly so the algorithm keeps testing you.";
    if (last.includes("post") && last.includes("when"))
      return "Your audience peaks 7–9pm local on Tue/Thu and Sunday mornings. Post reels 30 minutes before the peak.";
    if (last.includes("grow") || last.includes("followers"))
      return "Three levers: post 4 reels/week, reply to every comment in the first hour, and go live once a week. Consistency beats virality.";
    return "I can help with captions, hashtags, posting times, content ideas and growth strategy. What are you working on?";
  },

  /* ---------------- Monetization — /api/monetization ---------------- */

  async getEarnings(): Promise<KliqEarnings> {
    if (API_URL) return http<KliqEarnings>("/api/monetization/earnings");
    await delay(160);
    return demoEarnings;
  },

  async getTiers(username?: string): Promise<KliqTier[]> {
    if (API_URL)
      return http<KliqTier[]>(
        `/api/monetization/tiers${username ? `?username=${encodeURIComponent(username)}` : ""}`,
      );
    await delay(140);
    return demoTiers;
  },

  async toggleSubscription(tierId: string): Promise<KliqTier> {
    if (API_URL)
      return http<KliqTier>(`/api/monetization/tiers/${tierId}/subscribe`, { method: "POST" });
    await delay(120);
    const tier = demoTiers.find((t) => t.id === tierId)!;
    tier.subscribed = !tier.subscribed;
    tier.subscribers += tier.subscribed ? 1 : -1;
    return tier;
  },

  /** Send a tip to a creator. Expected route: POST /api/monetization/tip */
  async sendTip(username: string, amountCents: number, note?: string): Promise<{ ok: boolean }> {
    if (API_URL)
      return http<{ ok: boolean }>("/api/monetization/tip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, amountCents, note }),
      });
    await delay(300);
    demoEarnings.tipsCents += amountCents;
    demoEarnings.balanceCents += amountCents;
    return { ok: true };
  },

  /** Request a payout of the available balance. POST /api/monetization/payout */
  async requestPayout(): Promise<{ ok: boolean; amountCents: number }> {
    if (API_URL) return http<{ ok: boolean; amountCents: number }>("/api/monetization/payout", { method: "POST" });
    await delay(400);
    const amountCents = demoEarnings.balanceCents;
    demoEarnings.balanceCents = 0;
    return { ok: true, amountCents };
  },

  /* ---------------- KliqTube — /api/videos ---------------- */

  /** Video catalogue. GET /api/videos?q=&channel= */
  async getVideos(params?: { q?: string; channel?: string }): Promise<KliqVideo[]> {
    if (API_URL) {
      const qs = new URLSearchParams();
      if (params?.q) qs.set("q", params.q);
      if (params?.channel) qs.set("channel", params.channel);
      return http<KliqVideo[]>(`/api/videos${qs.toString() ? `?${qs}` : ""}`);
    }
    await delay(160);
    const q = params?.q?.toLowerCase();
    return demoStore.videos.filter(
      (v) =>
        (!params?.channel || v.author.username === params.channel) &&
        (!q || v.title.toLowerCase().includes(q) || v.description.toLowerCase().includes(q)),
    );
  },

  /** Single video. GET /api/videos/:id */
  async getVideo(videoId: string): Promise<KliqVideo> {
    if (API_URL) return http<KliqVideo>(`/api/videos/${videoId}`);
    await delay(100);
    return demoStore.videos.find((v) => v.id === videoId)!;
  },

  /**
   * Step 1 of upload: ask the backend for a signed direct-upload URL from the
   * video host (Mux / Cloudflare Stream). POST /api/videos/upload-url
   */
  async createUploadTicket(meta: {
    title: string;
    description: string;
    visibility: string;
  }): Promise<KliqUploadTicket> {
    return http<KliqUploadTicket>("/api/videos/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(meta),
    });
  },

  /**
   * Full upload flow: ticket -> direct PUT to the host -> row becomes
   * "processing" until the host webhook flips it to "ready".
   * With no API URL configured the file plays locally for design review.
   */
  async uploadVideo(
    input: NewVideoInput,
    onProgress?: (pct: number) => void,
  ): Promise<KliqVideo> {
    if (API_URL) {
      const ticket = await this.createUploadTicket({
        title: input.title,
        description: input.description,
        visibility: input.visibility,
      });
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", ticket.uploadUrl);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload ${xhr.status}`)));
        xhr.onerror = () => reject(new Error("Upload failed"));
        xhr.send(input.file);
      });
      return http<KliqVideo>(`/api/videos/${ticket.videoId}/finalize`, { method: "POST" });
    }

    onProgress?.(100);
    await delay(400);
    const video: KliqVideo = {
      id: `v_${Date.now()}`,
      author: me,
      title: input.title,
      description: input.description,
      mp4Url: URL.createObjectURL(input.file),
      durationSeconds: 0,
      viewsCount: 0,
      likesCount: 0,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
      likedByMe: false,
      status: "ready",
      visibility: input.visibility,
    };
    demoStore.videos = [video, ...demoStore.videos];
    return video;
  },

  /** POST /api/videos/:id/like */
  async toggleVideoLike(videoId: string): Promise<KliqVideo> {
    if (API_URL) return http<KliqVideo>(`/api/videos/${videoId}/like`, { method: "POST" });
    await delay(90);
    const v = demoStore.videos.find((x) => x.id === videoId)!;
    v.likedByMe = !v.likedByMe;
    v.likesCount += v.likedByMe ? 1 : -1;
    return { ...v };
  },

  /** POST /api/videos/:id/view */
  async recordVideoView(videoId: string): Promise<void> {
    if (API_URL) {
      await http(`/api/videos/${videoId}/view`, { method: "POST" });
      return;
    }
    const v = demoStore.videos.find((x) => x.id === videoId);
    if (v) v.viewsCount += 1;
  },

  /** GET /api/videos/:id/comments */
  async getVideoComments(videoId: string): Promise<KliqVideoComment[]> {
    if (API_URL) return http<KliqVideoComment[]>(`/api/videos/${videoId}/comments`);
    await delay(120);
    return demoStore.videoComments.filter((c) => c.videoId === videoId);
  },

  /** POST /api/videos/:id/comments { text } */
  async addVideoComment(videoId: string, text: string): Promise<KliqVideoComment> {
    if (API_URL)
      return http<KliqVideoComment>(`/api/videos/${videoId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    await delay(140);
    const comment: KliqVideoComment = {
      id: `vc_${Date.now()}`,
      videoId,
      author: me,
      text,
      createdAt: new Date().toISOString(),
      likesCount: 0,
    };
    demoStore.videoComments = [...demoStore.videoComments, comment];
    const v = demoStore.videos.find((x) => x.id === videoId);
    if (v) v.commentsCount += 1;
    return comment;
  },

  /** GET /api/channels/:username */
  async getChannel(username: string): Promise<KliqChannel> {
    if (API_URL) return http<KliqChannel>(`/api/channels/${encodeURIComponent(username)}`);
    await delay(120);
    return (
      demoStore.channels.find((c) => c.username === username) ?? {
        id: username,
        username,
        displayName: username,
        subscribersCount: 0,
        videosCount: 0,
        totalViews: 0,
        subscribed: false,
      }
    );
  },

  /** POST /api/channels/:username/subscribe */
  async toggleChannelSubscribe(username: string): Promise<KliqChannel> {
    if (API_URL)
      return http<KliqChannel>(`/api/channels/${encodeURIComponent(username)}/subscribe`, {
        method: "POST",
      });
    await delay(120);
    const c = demoStore.channels.find((x) => x.username === username)!;
    c.subscribed = !c.subscribed;
    c.subscribersCount += c.subscribed ? 1 : -1;
    return { ...c };
  },

  /* ---------------- Dating — /api/dating ---------------- */

  /** Swipe deck of candidates. GET /api/dating/deck */
  async getDatingDeck(): Promise<KliqDatingProfile[]> {
    if (API_URL) return http<KliqDatingProfile[]>("/api/dating/deck");
    await delay(160);
    return demoStore.datingDeck.filter((p) => !demoStore.datingSwiped.has(p.user.id));
  },

  /** My dating profile, or null if not created yet. GET /api/dating/profile */
  async getMyDatingProfile(): Promise<KliqDatingProfile | null> {
    if (API_URL) return http<KliqDatingProfile | null>("/api/dating/profile");
    await delay(100);
    return demoStore.myDatingProfile;
  },

  /** Create/update my dating profile. PUT /api/dating/profile */
  async saveDatingProfile(input: {
    age: number;
    location: string;
    bio: string;
    interests: string[];
    lookingFor: string;
    prefs: KliqDatingPrefs;
  }): Promise<KliqDatingProfile> {
    if (API_URL)
      return http<KliqDatingProfile>("/api/dating/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
    await delay(180);
    demoStore.myDatingProfile = {
      user: me,
      age: input.age,
      location: input.location,
      bio: input.bio,
      photos: [],
      interests: input.interests,
      distanceMiles: 0,
      lookingFor: input.lookingFor,
      verified: true,
    };
    demoStore.datingPrefs = input.prefs;
    return demoStore.myDatingProfile;
  },

  /** Discovery preferences. GET/PUT /api/dating/prefs */
  async getDatingPrefs(): Promise<KliqDatingPrefs> {
    if (API_URL) return http<KliqDatingPrefs>("/api/dating/prefs");
    await delay(80);
    return demoStore.datingPrefs;
  },

  /**
   * Swipe on a candidate. POST /api/dating/swipe { userId, direction }
   * Returns a KliqMatch when the like is mutual.
   */
  async swipeDating(userId: string, direction: KliqSwipeDirection): Promise<KliqSwipeResult> {
    if (API_URL)
      return http<KliqSwipeResult>("/api/dating/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, direction }),
      });
    await delay(140);
    demoStore.datingSwiped.add(userId);
    // Demo: every 3rd like is a mutual match.
    if (direction === "like" && demoStore.datingSwiped.size % 3 === 0) {
      const profile = demoStore.datingDeck.find((p) => p.user.id === userId);
      if (profile) {
        const match: KliqMatch = {
          id: `match_${Date.now()}`,
          user: profile.user,
          photoUrl: profile.photos[0],
          matchedAt: new Date().toISOString(),
          unreadCount: 0,
        };
        demoStore.matches = [match, ...demoStore.matches];
        return { direction, match };
      }
    }
    return { direction };
  },

  /** Mutual matches, newest activity first. GET /api/dating/matches */
  async getMatches(): Promise<KliqMatch[]> {
    if (API_URL) return http<KliqMatch[]>("/api/dating/matches");
    await delay(140);
    return demoStore.matches;
  },

  /** Match chat. GET/POST /api/dating/matches/:id/messages */
  async getMatchMessages(matchId: string): Promise<KliqMatchMessage[]> {
    if (API_URL)
      return http<KliqMatchMessage[]>(`/api/dating/matches/${matchId}/messages`);
    await delay(120);
    return demoStore.matchMessages.filter((m) => m.matchId === matchId);
  },

  async sendMatchMessage(matchId: string, text: string): Promise<KliqMatchMessage> {
    if (API_URL)
      return http<KliqMatchMessage>(`/api/dating/matches/${matchId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    await delay(80);
    const msg: KliqMatchMessage = {
      id: `mm_${Date.now()}`,
      matchId,
      author: me,
      text,
      createdAt: new Date().toISOString(),
      mine: true,
    };
    demoStore.matchMessages = [...demoStore.matchMessages, msg];
    demoStore.matches = demoStore.matches.map((m) =>
      m.id === matchId ? { ...m, lastMessage: text, lastMessageAt: msg.createdAt } : m,
    );
    return msg;
  },

  /* ---------------- Radio — /api/radio ---------------- */

  /** Station directory. GET /api/radio/stations?genre= */
  async getStations(genre?: string): Promise<KliqStation[]> {
    if (API_URL) {
      const qs = genre && genre !== "All" ? `?genre=${encodeURIComponent(genre)}` : "";
      return http<KliqStation[]>(`/api/radio/stations${qs}`);
    }
    await delay(140);
    return genre && genre !== "All"
      ? demoStore.stations.filter((s) => s.genre === genre)
      : demoStore.stations;
  },

  /** Single station with current track. GET /api/radio/stations/:slug */
  async getStation(slug: string): Promise<KliqStation> {
    if (API_URL) return http<KliqStation>(`/api/radio/stations/${slug}`);
    await delay(100);
    const s = demoStore.stations.find((x) => x.slug === slug);
    if (!s) throw new Error(`Station not found: ${slug}`);
    return s;
  },

  /** Follow/unfollow a station. POST /api/radio/stations/:slug/follow */
  async toggleStationFollow(slug: string): Promise<KliqStation> {
    if (API_URL)
      return http<KliqStation>(`/api/radio/stations/${slug}/follow`, { method: "POST" });
    await delay(90);
    demoStore.stations = demoStore.stations.map((s) =>
      s.slug === slug ? { ...s, following: !s.following } : s,
    );
    return demoStore.stations.find((s) => s.slug === slug)!;
  },

  /**
   * Listener heartbeat while a station is playing — drives the live listener
   * count. POST /api/radio/stations/:slug/listen
   */
  async heartbeatListener(slug: string): Promise<{ listeners: number }> {
    if (API_URL)
      return http<{ listeners: number }>(`/api/radio/stations/${slug}/listen`, {
        method: "POST",
      });
    const s = demoStore.stations.find((x) => x.slug === slug);
    return { listeners: s?.listeners ?? 0 };
  },

  /* ---------------- Games — /api/games ---------------- */

  /** Game hub. GET /api/games?category= */
  async getGames(category?: string): Promise<KliqGame[]> {
    if (API_URL) {
      const qs = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
      return http<KliqGame[]>(`/api/games${qs}`);
    }
    await delay(140);
    return category && category !== "All"
      ? demoStore.games.filter((g) => g.category === category)
      : demoStore.games;
  },

  /** Top scores for a game. GET /api/games/:slug/leaderboard */
  async getLeaderboard(slug: string): Promise<KliqLeaderboardEntry[]> {
    if (API_URL) return http<KliqLeaderboardEntry[]>(`/api/games/${slug}/leaderboard`);
    await delay(120);
    return demoLeaderboards[slug] ?? [];
  },

  /** Submit a finished run. POST /api/games/:slug/scores { score } */
  async submitScore(slug: string, score: number): Promise<{ best: number }> {
    if (API_URL)
      return http<{ best: number }>(`/api/games/${slug}/scores`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score }),
      });
    await delay(100);
    const g = demoStore.games.find((x) => x.slug === slug);
    if (g && (!g.myBestScore || score > g.myBestScore)) g.myBestScore = score;
    return { best: g?.myBestScore ?? score };
  },

  /** Challenges involving me. GET /api/games/challenges */
  async getChallenges(): Promise<KliqChallenge[]> {
    if (API_URL) return http<KliqChallenge[]>("/api/games/challenges");
    await delay(120);
    return demoStore.challenges;
  },

  /** Challenge a friend. POST /api/games/:slug/challenges { username } */
  async sendChallenge(slug: string, username: string): Promise<KliqChallenge> {
    if (API_URL)
      return http<KliqChallenge>(`/api/games/${slug}/challenges`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
    await delay(140);
    const game = demoStore.games.find((g) => g.slug === slug)!;
    const challenge: KliqChallenge = {
      id: `ch_${Date.now()}`,
      game,
      from: me,
      to: { id: username, username, displayName: username },
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    demoStore.challenges = [challenge, ...demoStore.challenges];
    return challenge;
  },

  /** Accept/decline an incoming challenge. POST /api/games/challenges/:id/respond { accept } */
  async respondChallenge(id: string, accept: boolean): Promise<KliqChallenge> {
    if (API_URL)
      return http<KliqChallenge>(`/api/games/challenges/${id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accept }),
      });
    await delay(100);
    demoStore.challenges = demoStore.challenges.map((c) =>
      c.id === id ? { ...c, status: accept ? "accepted" : "declined" } : c,
    );
    return demoStore.challenges.find((c) => c.id === id)!;
  },

  /* ---------------- Events & ticketing — /api/events ---------------- */

  /** GET /api/events?category= */
  async getEvents(category?: string): Promise<KliqEvent[]> {
    if (API_URL) {
      const qs = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
      return http<KliqEvent[]>(`/api/events${qs}`);
    }
    await delay(140);
    return category && category !== "All"
      ? demoStore.events.filter((e) => e.category === category)
      : demoStore.events;
  },

  /** GET /api/events/:slug */
  async getEvent(slug: string): Promise<KliqEvent> {
    if (API_URL) return http<KliqEvent>(`/api/events/${slug}`);
    await delay(100);
    const e = demoStore.events.find((x) => x.slug === slug);
    if (!e) throw new Error(`Event not found: ${slug}`);
    return e;
  },

  /** Host a new event. POST /api/events */
  async createEvent(input: {
    title: string;
    description?: string;
    city?: string;
    venue?: string;
    isOnline?: boolean;
    category?: string;
    startsAt?: string;
    capacity?: number;
    ticketTypes?: { name: string; priceCents: number; remaining?: number }[];
  }): Promise<KliqEvent> {
    if (API_URL)
      return http<KliqEvent>("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
    await delay(200);
    const slug =
      input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "event";
    const ticketTypes =
      input.ticketTypes && input.ticketTypes.length
        ? input.ticketTypes.map((t, i) => ({
            id: `tt_${i}`,
            name: t.name,
            priceCents: t.priceCents,
            remaining: t.remaining ?? 100,
          }))
        : [{ id: "ga", name: "General Admission", priceCents: 0, remaining: input.capacity ?? 100 }];
    const ev: KliqEvent = {
      id: `ev_${Date.now()}`,
      slug,
      title: input.title,
      description: input.description ?? "",
      coverUrl: "",
      startsAt: input.startsAt ?? new Date(Date.now() + 7 * 86_400_000).toISOString(),
      venue: input.venue ?? (input.isOnline ? "Online" : ""),
      city: input.city ?? "",
      isOnline: !!input.isOnline,
      category: input.category ?? "Community",
      currency: "USD",
      attendeesCount: 0,
      capacity: input.capacity ?? 0,
      host: me,
      rsvped: false,
      ticketTypes,
    };
    demoStore.events = [ev, ...demoStore.events];
    return ev;
  },

  /** POST /api/events/:slug/rsvp */
  async toggleRsvp(slug: string): Promise<KliqEvent> {
    if (API_URL) return http<KliqEvent>(`/api/events/${slug}/rsvp`, { method: "POST" });
    await delay(90);
    demoStore.events = demoStore.events.map((e) =>
      e.slug === slug
        ? { ...e, rsvped: !e.rsvped, attendeesCount: e.attendeesCount + (e.rsvped ? -1 : 1) }
        : e,
    );
    return demoStore.events.find((e) => e.slug === slug)!;
  },

  /** POST /api/events/:slug/tickets { ticketTypeId, quantity } */
  async buyTicket(slug: string, ticketTypeId: string, quantity = 1): Promise<KliqTicket> {
    if (API_URL)
      return http<KliqTicket>(`/api/events/${slug}/tickets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketTypeId, quantity }),
      });
    await delay(200);
    const event = demoStore.events.find((e) => e.slug === slug)!;
    const type = event.ticketTypes.find((t) => t.id === ticketTypeId)!;
    type.remaining = Math.max(0, type.remaining - quantity);
    const ticket: KliqTicket = {
      id: `tk_${Date.now()}`,
      eventId: event.id,
      eventTitle: event.title,
      ticketTypeName: type.name,
      code: `KLQ-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`,
      purchasedAt: new Date().toISOString(),
    };
    demoStore.tickets = [ticket, ...demoStore.tickets];
    return ticket;
  },

  /**
   * POST /api/events/:slug/checkout { ticketTypeId, quantity }
   * Paid tickets: returns a Stripe Checkout URL. The ticket is issued by the
   * Stripe webhook once the payment clears (server/routes/ticket-checkout.js).
   */
  async startTicketCheckout(
    slug: string,
    ticketTypeId: string,
    quantity = 1,
  ): Promise<{ checkoutUrl: string }> {
    if (API_URL)
      return http<{ checkoutUrl: string }>(`/api/events/${slug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketTypeId, quantity }),
      });
    await delay(200);
    return { checkoutUrl: "" };
  },

  /** GET /api/events/tickets/mine */
  async getMyTickets(): Promise<KliqTicket[]> {
    if (API_URL) return http<KliqTicket[]>("/api/events/tickets/mine");
    await delay(110);
    return demoStore.tickets;
  },

  /* ---------------- Jobs & collabs — /api/jobs ---------------- */

  /** GET /api/jobs?type=&q= */
  async getJobs(type?: string, q?: string): Promise<KliqJob[]> {
    if (API_URL) {
      const params = new URLSearchParams();
      if (type && type !== "All") params.set("type", type);
      if (q) params.set("q", q);
      const qs = params.toString();
      return http<KliqJob[]>(`/api/jobs${qs ? `?${qs}` : ""}`);
    }
    await delay(140);
    const needle = (q ?? "").toLowerCase();
    return demoStore.jobs.filter(
      (j) =>
        (!type || type === "All" || j.type === type) &&
        (!needle ||
          j.title.toLowerCase().includes(needle) ||
          j.org.toLowerCase().includes(needle) ||
          j.tags.some((t) => t.toLowerCase().includes(needle))),
    );
  },

  /** POST /api/jobs/:slug/apply { message } */
  async applyToJob(slug: string, message: string): Promise<KliqJob> {
    if (API_URL)
      return http<KliqJob>(`/api/jobs/${slug}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
    await delay(180);
    demoStore.jobs = demoStore.jobs.map((j) => (j.slug === slug ? { ...j, applied: true } : j));
    return demoStore.jobs.find((j) => j.slug === slug)!;
  },

  /* ---------------- Polls & Q&A — /api/polls, /api/questions ---------------- */

  /** GET /api/polls */
  async getPolls(): Promise<KliqPoll[]> {
    if (API_URL) return http<KliqPoll[]>("/api/polls");
    await delay(120);
    return demoStore.polls;
  },

  /** POST /api/polls { question, options } */
  async createPoll(question: string, options: string[], hours = 24): Promise<KliqPoll> {
    if (API_URL)
      return http<KliqPoll>("/api/polls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, options, hours }),
      });
    await delay(160);
    const poll: KliqPoll = {
      id: `pl_${Date.now()}`,
      author: me,
      question,
      options: options.map((label, i) => ({ id: `o_${Date.now()}_${i}`, label, votes: 0 })),
      totalVotes: 0,
      endsAt: new Date(Date.now() + hours * 3_600_000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    demoStore.polls = [poll, ...demoStore.polls];
    return poll;
  },

  /** POST /api/polls/:id/vote { optionId } */
  async votePoll(pollId: string, optionId: string): Promise<KliqPoll> {
    if (API_URL)
      return http<KliqPoll>(`/api/polls/${pollId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId }),
      });
    await delay(90);
    demoStore.polls = demoStore.polls.map((p) => {
      if (p.id !== pollId || p.myVoteOptionId) return p;
      return {
        ...p,
        myVoteOptionId: optionId,
        totalVotes: p.totalVotes + 1,
        options: p.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o)),
      };
    });
    return demoStore.polls.find((p) => p.id === pollId)!;
  },

  /** GET /api/questions */
  async getQuestions(): Promise<KliqQuestion[]> {
    if (API_URL) return http<KliqQuestion[]>("/api/questions");
    await delay(120);
    return [...demoStore.questions].sort((a, b) => b.upvotes - a.upvotes);
  },

  /** POST /api/questions { text } */
  async askQuestion(text: string): Promise<KliqQuestion> {
    if (API_URL)
      return http<KliqQuestion>("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    await delay(150);
    const q: KliqQuestion = {
      id: `q_${Date.now()}`,
      author: me,
      text,
      createdAt: new Date().toISOString(),
      upvotes: 0,
      upvotedByMe: false,
    };
    demoStore.questions = [q, ...demoStore.questions];
    return q;
  },

  /** POST /api/questions/:id/upvote */
  async upvoteQuestion(id: string): Promise<KliqQuestion> {
    if (API_URL) return http<KliqQuestion>(`/api/questions/${id}/upvote`, { method: "POST" });
    await delay(70);
    demoStore.questions = demoStore.questions.map((q) =>
      q.id === id
        ? { ...q, upvotedByMe: !q.upvotedByMe, upvotes: q.upvotes + (q.upvotedByMe ? -1 : 1) }
        : q,
    );
    return demoStore.questions.find((q) => q.id === id)!;
  },

  /* ---------------- Verification & trust — /api/trust ---------------- */

  /** GET /api/trust */
  async getTrust(): Promise<KliqTrust> {
    if (API_URL) return http<KliqTrust>("/api/trust");
    await delay(120);
    return demoStore.trust;
  },

  /** POST /api/trust/verify { category, links } */
  async requestVerification(category: string, links: string): Promise<KliqTrust> {
    if (API_URL)
      return http<KliqTrust>("/api/trust/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, links }),
      });
    await delay(220);
    demoStore.trust = { ...demoStore.trust, pendingReview: true };
    return demoStore.trust;
  },

  /**
   * POST /api/identity/session
   * Starts a Stripe Identity document + selfie check and returns the hosted
   * URL. The webhook flips the account to ID-verified when it passes.
   */
  async startIdentityCheck(): Promise<{ url: string }> {
    if (API_URL) return http<{ url: string }>("/api/identity/session", { method: "POST" });
    await delay(200);
    return { url: "" };
  },

  /* ---------------- Advanced search — /api/search ---------------- */

  /** GET /api/search?q=&type=&sort=&within= */
  async search(filters: KliqSearchFilters): Promise<KliqSearchResults> {
    if (API_URL) {
      const params = new URLSearchParams({
        q: filters.query,
        type: filters.type,
        sort: filters.sort,
        within: String(filters.within),
      });
      return http<KliqSearchResults>(`/api/search?${params.toString()}`);
    }
    await delay(160);
    const q = filters.query.trim().toLowerCase();
    const cutoff = filters.within ? Date.now() - filters.within * 86_400_000 : 0;
    const fresh = (iso: string) => !cutoff || new Date(iso).getTime() >= cutoff;
    const hit = (...fields: (string | undefined)[]) =>
      !q || fields.some((f) => (f ?? "").toLowerCase().includes(q));

    let posts = demoStore.posts.filter((p) => hit(p.text, p.author.username) && fresh(p.createdAt));
    posts =
      filters.sort === "recent"
        ? [...posts].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
        : [...posts].sort((a, b) => b.likesCount - a.likesCount);

    const tagCounts = new Map<string, number>();
    for (const p of demoStore.posts) {
      for (const raw of p.text.match(/#[\w]+/g) ?? []) {
        const tag = raw.slice(1).toLowerCase();
        if (!q || tag.includes(q.replace("#", ""))) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }

    const all: KliqSearchResults = {
      people: demoProfiles.filter((u) => hit(u.username, u.displayName, u.bio)),
      posts,
      videos: demoStore.videos.filter((v) => hit(v.title, v.author.username)),
      kliqs: demoStore.communities.filter((c) => hit(c.name, c.description)),
      tags: [...tagCounts.entries()]
        .map(([tag, postsCount]) => ({ tag, postsCount }))
        .sort((a, b) => b.postsCount - a.postsCount),
    };
    if (filters.type === "all") return all;
    return {
      people: filters.type === "people" ? all.people : [],
      posts: filters.type === "posts" ? all.posts : [],
      videos: filters.type === "videos" ? all.videos : [],
      kliqs: filters.type === "kliqs" ? all.kliqs : [],
      tags: filters.type === "tags" ? all.tags : [],
    };
  },

  /* ---------------- Badges & achievements — /api/achievements ---------------- */

  /** GET /api/achievements */
  async getAchievements(): Promise<KliqAchievements> {
    if (API_URL) return http<KliqAchievements>("/api/achievements");
    await delay(130);
    return demoStore.achievements;
  },

  /** POST /api/achievements/:id/claim */
  async claimBadge(id: string): Promise<KliqAchievements> {
    if (API_URL) return http<KliqAchievements>(`/api/achievements/${id}/claim`, { method: "POST" });
    await delay(150);
    demoStore.achievements = {
      ...demoStore.achievements,
      badges: demoStore.achievements.badges.map((b) =>
        b.id === id && b.progress >= b.goal && !b.earnedAt
          ? { ...b, earnedAt: new Date().toISOString() }
          : b,
      ),
    };
    return demoStore.achievements;
  },

  /* ---------------- Camera effects ---------------- */

  /** Effect presets are client-side; GET /api/effects can override them. */
  async getEffects(): Promise<KliqEffect[]> {
    if (API_URL) {
      try {
        return await http<KliqEffect[]>("/api/effects");
      } catch {
        return demoEffects;
      }
    }
    return demoEffects;
  },

  /* ---------------- News & announcements — /api/announcements ---------------- */

  /** GET /api/announcements?category= */
  async getAnnouncements(category?: string): Promise<KliqAnnouncement[]> {
    if (API_URL) {
      const qs = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
      return http<KliqAnnouncement[]>(`/api/announcements${qs}`);
    }
    await delay(120);
    const list =
      category && category !== "All"
        ? demoStore.announcements.filter((a) => a.category === category)
        : demoStore.announcements;
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  },

  /** POST /api/announcements/:id/read */
  async markAnnouncementRead(id: string): Promise<KliqAnnouncement> {
    if (API_URL) return http<KliqAnnouncement>(`/api/announcements/${id}/read`, { method: "POST" });
    await delay(60);
    demoStore.announcements = demoStore.announcements.map((a) =>
      a.id === id ? { ...a, readByMe: true } : a,
    );
    return demoStore.announcements.find((a) => a.id === id)!;
  },
};



export const isLiveBackend = Boolean(API_URL);
