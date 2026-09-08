import type {
  KliqAnalytics,
  KliqChallenge,
  KliqComment,
  KliqEarnings,
  KliqCommunity,
  KliqConversation,
  KliqDatingPrefs,
  KliqDatingProfile,
  KliqGame,
  KliqLeaderboardEntry,
  KliqListing,
  KliqLiveChatMessage,
  KliqLiveStream,
  KliqMatch,
  KliqMatchMessage,
  KliqMessage,
  KliqNotification,
  KliqPost,
  KliqProfile,
  KliqReel,
  KliqStation,
  KliqStory,
  KliqTier,
  KliqVideo,
  KliqVideoComment,
  KliqChannel,
  KliqAchievements,
  KliqAnnouncement,
  KliqEffect,
  KliqEvent,
  KliqJob,
  KliqPoll,
  KliqQuestion,
  KliqTicket,
  KliqTrust,
} from "./types";

const now = Date.now();
const iso = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();

export const demoPosts: KliqPost[] = [
  {
    id: "p1",
    author: {
      id: "u1",
      username: "studio155th",
      displayName: "Studio 155th",
      verified: true,
    },
    text: "Welcome to the next generation of Kliq365 — a feed built for creators first. Faster, cleaner, and yours. 🔥",
    createdAt: iso(12),
    likesCount: 342,
    commentsCount: 41,
    sharesCount: 18,
    likedByMe: true,
  },
  {
    id: "p2",
    author: {
      id: "u2",
      username: "nyc.creator",
      displayName: "NYC Creator",
    },
    text: "Golden hour on 5th Ave. This is why I shoot every single evening.",
    mediaUrl:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1080&auto=format&fit=crop",
    mediaType: "image",
    createdAt: iso(48),
    likesCount: 1204,
    commentsCount: 132,
    sharesCount: 87,
    likedByMe: false,
  },
  {
    id: "p3",
    author: {
      id: "u3",
      username: "thekliqshow",
      displayName: "The Kliq Show",
      verified: true,
    },
    text: "Going LIVE tonight at 8pm EST — new features reveal, Q&A, and a surprise guest. Set your reminders. 🎙️",
    createdAt: iso(95),
    likesCount: 586,
    commentsCount: 203,
    sharesCount: 64,
    likedByMe: false,
  },
  {
    id: "p4",
    author: {
      id: "u4",
      username: "foodie.mia",
      displayName: "Mia Eats",
    },
    text: "Sunday brunch hits different when you make it at home 🥞🍓",
    mediaUrl:
      "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=1080&auto=format&fit=crop",
    mediaType: "image",
    createdAt: iso(240),
    likesCount: 812,
    commentsCount: 76,
    sharesCount: 22,
    likedByMe: false,
  },
];

export const demoProfiles: KliqProfile[] = [
  {
    id: "u1",
    username: "studio155th",
    displayName: "Studio 155th",
    verified: true,
    bio: "Building Kliq365 — the creator-first social platform. 🚀",
    followersCount: 12400,
    followingCount: 320,
    postsCount: 142,
    isFollowing: true,
  },
  {
    id: "u2",
    username: "nyc.creator",
    displayName: "NYC Creator",
    bio: "Photography, city life, and golden hour. 📸",
    followersCount: 8700,
    followingCount: 540,
    postsCount: 89,
    isFollowing: false,
  },
  {
    id: "u3",
    username: "thekliqshow",
    displayName: "The Kliq Show",
    verified: true,
    bio: "Live shows every week. Tune in. 🎙️",
    followersCount: 45200,
    followingCount: 120,
    postsCount: 312,
    isFollowing: false,
  },
  {
    id: "u4",
    username: "foodie.mia",
    displayName: "Mia Eats",
    bio: "Brunch enthusiast. Home cook. 🥞",
    followersCount: 5300,
    followingCount: 890,
    postsCount: 210,
    isFollowing: false,
  },
];

export const demoComments: KliqComment[] = [
  {
    id: "c1",
    postId: "p1",
    author: { id: "u5", username: "jaydaily", displayName: "Jay Daily" },
    text: "This looks incredible 👏",
    createdAt: iso(8),
    likesCount: 12,
  },
  {
    id: "c2",
    postId: "p1",
    author: { id: "u6", username: "creatorscorner", displayName: "Creators Corner", verified: true },
    text: "Creators first — finally. Let's go!",
    createdAt: iso(5),
    likesCount: 9,
  },
];

const DAY_MS = 24 * 60 * 60_000;

export const demoStories: KliqStory[] = [
  {
    id: "s1",
    author: { id: "u2", username: "nyc.creator", displayName: "NYC Creator" },
    mediaUrl:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1080&auto=format&fit=crop",
    mediaType: "image",
    caption: "Golden hour never misses ✨",
    createdAt: iso(60),
    expiresAt: new Date(now + DAY_MS - 60 * 60_000).toISOString(),
    viewedByMe: false,
  },
  {
    id: "s2",
    author: { id: "u3", username: "thekliqshow", displayName: "The Kliq Show", verified: true },
    mediaUrl:
      "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=1080&auto=format&fit=crop",
    mediaType: "image",
    caption: "Studio is set. Tonight at 8pm 🎙️",
    createdAt: iso(180),
    expiresAt: new Date(now + DAY_MS - 180 * 60_000).toISOString(),
    viewedByMe: false,
  },
  {
    id: "s3",
    author: { id: "u4", username: "foodie.mia", displayName: "Mia Eats" },
    mediaUrl:
      "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=1080&auto=format&fit=crop",
    mediaType: "image",
    caption: "Brunch prep 🥞",
    createdAt: iso(300),
    expiresAt: new Date(now + DAY_MS - 300 * 60_000).toISOString(),
    viewedByMe: true,
  },
  {
    id: "s4",
    author: { id: "u1", username: "studio155th", displayName: "Studio 155th", verified: true },
    mediaUrl:
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1080&auto=format&fit=crop",
    mediaType: "image",
    caption: "Shipping something new this week 🚀",
    createdAt: iso(420),
    expiresAt: new Date(now + DAY_MS - 420 * 60_000).toISOString(),
    viewedByMe: false,
  },
];

/* ---------------- Reels ---------------- */

const u = (i: number) => demoProfiles[i]!;

export const demoReels: KliqReel[] = [
  {
    id: "r1",
    author: u(1),
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    posterUrl:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=720&auto=format&fit=crop",
    caption: "60 seconds of NYC golden hour ✨ #reels #nyc",
    soundName: "Original audio · NYC Creator",
    createdAt: iso(30),
    likesCount: 5420,
    commentsCount: 231,
    sharesCount: 190,
    viewsCount: 128400,
    likedByMe: false,
  },
  {
    id: "r2",
    author: u(3),
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    posterUrl:
      "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=720&auto=format&fit=crop",
    caption: "3-ingredient pancakes, no cap 🥞 #foodie",
    soundName: "Sunny Morning · Kliq Sounds",
    createdAt: iso(140),
    likesCount: 9120,
    commentsCount: 640,
    sharesCount: 402,
    viewsCount: 302100,
    likedByMe: true,
  },
  {
    id: "r3",
    author: u(2),
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    posterUrl:
      "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=720&auto=format&fit=crop",
    caption: "Backstage before tonight's show 🎙️",
    soundName: "Show Intro · The Kliq Show",
    createdAt: iso(310),
    likesCount: 2310,
    commentsCount: 98,
    sharesCount: 51,
    viewsCount: 74200,
    likedByMe: false,
  },
];

/* ---------------- Messaging ---------------- */

export const demoConversations: KliqConversation[] = [
  {
    id: "cv1",
    participants: [u(1)],
    lastMessage: "Sent you the raw files 📁",
    lastMessageAt: iso(4),
    unreadCount: 2,
    isGroup: false,
  },
  {
    id: "cv2",
    participants: [u(0), u(2), u(3)],
    title: "Creator Council",
    lastMessage: "Kliq365 launch plan for Friday?",
    lastMessageAt: iso(22),
    unreadCount: 0,
    isGroup: true,
  },
  {
    id: "cv3",
    participants: [u(3)],
    lastMessage: "That brunch spot was unreal 🥞",
    lastMessageAt: iso(180),
    unreadCount: 0,
    isGroup: false,
  },
];

export const demoMessages: KliqMessage[] = [
  {
    id: "m1",
    conversationId: "cv1",
    author: u(1),
    text: "Yo! Did the shoot go through?",
    createdAt: iso(30),
    mine: false,
  },
  {
    id: "m2",
    conversationId: "cv1",
    author: { id: "me", username: "you", displayName: "You", verified: true },
    text: "Yeah — wrapped at sunset. Colors are insane.",
    createdAt: iso(20),
    mine: true,
  },
  {
    id: "m3",
    conversationId: "cv1",
    author: u(1),
    text: "Sent you the raw files 📁",
    createdAt: iso(4),
    mine: false,
  },
  {
    id: "m4",
    conversationId: "cv2",
    author: u(2),
    text: "Kliq365 launch plan for Friday?",
    createdAt: iso(22),
    mine: false,
  },
  {
    id: "m5",
    conversationId: "cv3",
    author: u(3),
    text: "That brunch spot was unreal 🥞",
    createdAt: iso(180),
    mine: false,
  },
];

/* ---------------- Notifications ---------------- */

export const demoNotifications: KliqNotification[] = [
  {
    id: "n1",
    type: "like",
    actor: u(1),
    text: "liked your post",
    createdAt: iso(3),
    read: false,
    postId: "p1",
  },
  {
    id: "n2",
    type: "follow",
    actor: u(3),
    text: "started following you",
    createdAt: iso(26),
    read: false,
  },
  {
    id: "n3",
    type: "comment",
    actor: u(2),
    text: 'commented: "Creators first — finally!"',
    createdAt: iso(65),
    read: true,
    postId: "p1",
  },
  {
    id: "n4",
    type: "live",
    actor: u(2),
    text: "is live right now",
    createdAt: iso(90),
    read: true,
  },
  {
    id: "n5",
    type: "mention",
    actor: u(0),
    text: "mentioned you in a post",
    createdAt: iso(400),
    read: true,
    postId: "p1",
  },
];

/* ---------------- Live ---------------- */

export const demoStreams: KliqLiveStream[] = [
  {
    id: "l1",
    host: u(2),
    title: "New Features Reveal + Q&A",
    category: "Talk Show",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=1080&auto=format&fit=crop",
    viewers: 4821,
    startedAt: iso(35),
    isLive: true,
  },
  {
    id: "l2",
    host: u(1),
    title: "Street photography walk — Brooklyn",
    category: "Creative",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1080&auto=format&fit=crop",
    viewers: 932,
    startedAt: iso(12),
    isLive: true,
  },
  {
    id: "l3",
    host: u(3),
    title: "Sunday brunch cook-along",
    category: "Food",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=1080&auto=format&fit=crop",
    viewers: 187,
    startedAt: iso(6),
    isLive: true,
  },
];

export const demoLiveChat: KliqLiveChatMessage[] = [
  {
    id: "lc1",
    streamId: "l1",
    author: u(0),
    text: "Let's gooo 🔥",
    createdAt: iso(2),
  },
  {
    id: "lc2",
    streamId: "l1",
    author: u(3),
    text: "The new feed is so much faster",
    createdAt: iso(1),
  },
];

/* ---------------- Marketplace ---------------- */

export const demoListings: KliqListing[] = [
  {
    id: "mk1",
    seller: u(1),
    title: "Lightroom Preset Pack — Golden Hour",
    description: "12 presets tuned for warm city light. One-click, RAW + JPEG.",
    priceCents: 2400,
    currency: "USD",
    imageUrl:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=800&auto=format&fit=crop",
    category: "Digital",
    createdAt: iso(120),
    location: "New York, NY",
  },
  {
    id: "mk2",
    seller: u(3),
    title: "Brunch Recipe eBook (40 recipes)",
    description: "Every weekend favorite, step by step, with shopping lists.",
    priceCents: 1500,
    currency: "USD",
    imageUrl:
      "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=800&auto=format&fit=crop",
    category: "Digital",
    createdAt: iso(360),
  },
  {
    id: "mk3",
    seller: u(0),
    title: "Kliq365 Creator Hoodie",
    description: "Heavyweight fleece, embroidered logo. Ships in 3 days.",
    priceCents: 6500,
    currency: "USD",
    imageUrl:
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&auto=format&fit=crop",
    category: "Merch",
    createdAt: iso(700),
    location: "Chicago, IL",
  },
  {
    id: "mk4",
    seller: u(2),
    title: "1:1 Live Stream Coaching (60 min)",
    description: "Setup, lighting, retention tactics and monetization review.",
    priceCents: 12000,
    currency: "USD",
    imageUrl:
      "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&auto=format&fit=crop",
    category: "Services",
    createdAt: iso(900),
  },
];

/* ---------------- Analytics ---------------- */

export const demoAnalytics: KliqAnalytics = {
  followers: 12400,
  followersChangePct: 8.4,
  impressions: 418200,
  impressionsChangePct: 22.1,
  engagementRatePct: 6.7,
  engagementChangePct: 1.9,
  earningsCents: 284500,
  earningsChangePct: -3.2,
  daily: Array.from({ length: 14 }, (_, i) => ({
    date: new Date(now - (13 - i) * DAY_MS).toISOString().slice(0, 10),
    views: 12000 + Math.round(Math.sin(i / 2) * 4200) + i * 620,
    engagement: 700 + Math.round(Math.cos(i / 3) * 220) + i * 35,
  })),
  topPosts: [
    { id: "p2", text: "Golden hour on 5th Ave.", views: 92400, likes: 1204 },
    { id: "p4", text: "Sunday brunch hits different", views: 61200, likes: 812 },
    { id: "p3", text: "Going LIVE tonight at 8pm EST", views: 48800, likes: 586 },
  ],
};

/* ---------------- Communities (Kliqs) ---------------- */

export const demoCommunities: KliqCommunity[] = [
  {
    id: "cm1",
    slug: "creators-lab",
    name: "Creators Lab",
    description: "Gear talk, edits, and growth experiments from full-time creators.",
    category: "Creators",
    coverUrl:
      "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=900&auto=format&fit=crop",
    membersCount: 18420,
    postsToday: 64,
    isPrivate: false,
    joined: true,
    moderators: [u(0), u(1)],
  },
  {
    id: "cm2",
    slug: "street-photo",
    name: "Street Photography",
    description: "Golden hour, grain, and the city after dark. Share one frame a day.",
    category: "Photo",
    coverUrl:
      "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=900&auto=format&fit=crop",
    membersCount: 9310,
    postsToday: 41,
    isPrivate: false,
    joined: false,
    moderators: [u(1)],
  },
  {
    id: "cm3",
    slug: "music-makers",
    name: "Music Makers",
    description: "Beats, stems, and release-day strategy for independent artists.",
    category: "Music",
    coverUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=900&auto=format&fit=crop",
    membersCount: 25890,
    postsToday: 112,
    isPrivate: false,
    joined: false,
    moderators: [u(2)],
  },
  {
    id: "cm4",
    slug: "kliq-founders",
    name: "Kliq Founders",
    description: "Private room for verified creators building businesses on Kliq365.",
    category: "Business",
    coverUrl:
      "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=900&auto=format&fit=crop",
    membersCount: 1240,
    postsToday: 9,
    isPrivate: true,
    joined: false,
    moderators: [u(0)],
  },
];

export const demoTiers: KliqTier[] = [
  {
    id: "t1",
    name: "Supporter",
    priceCents: 299,
    perks: ["Supporter badge on comments", "Early access to posts", "Monthly behind-the-scenes"],
    subscribers: 1840,
    popular: false,
    subscribed: false,
  },
  {
    id: "t2",
    name: "Inner Kliq",
    priceCents: 999,
    perks: [
      "Everything in Supporter",
      "Private Kliq community room",
      "Weekly livestream Q&A",
      "Unpublished reels and raw edits",
    ],
    subscribers: 620,
    popular: true,
    subscribed: false,
  },
  {
    id: "t3",
    name: "Studio Pass",
    priceCents: 2999,
    perks: [
      "Everything in Inner Kliq",
      "Monthly 1:1 portfolio review",
      "Presets and project files",
      "Name in credits",
    ],
    subscribers: 96,
    popular: false,
    subscribed: false,
  },
];

export const demoEarnings: KliqEarnings = {
  balanceCents: 184250,
  monthCents: 62310,
  monthChangePct: 18.4,
  tipsCents: 14820,
  subsCents: 38460,
  salesCents: 9030,
  payoutDate: new Date(now + 6 * 86_400_000).toISOString(),
  supporters: [
    { user: u(1), totalCents: 12800, since: iso(60 * 24 * 210), tierName: "Studio Pass" },
    { user: u(2), totalCents: 7400, since: iso(60 * 24 * 120), tierName: "Inner Kliq" },
    { user: u(3), totalCents: 3600, since: iso(60 * 24 * 64), tierName: "Inner Kliq" },
    { user: u(0), totalCents: 1500, since: iso(60 * 24 * 20), tierName: "Supporter" },
  ],
  payouts: [
    { id: "p1", label: "August payout", amountCents: 71240, date: iso(60 * 24 * 12), status: "paid" },
    { id: "p2", label: "July payout", amountCents: 58790, date: iso(60 * 24 * 43), status: "paid" },
    { id: "p3", label: "September payout", amountCents: 62310, date: iso(-60 * 24 * 6), status: "pending" },
  ],
};

/* ---------------- KliqTube demo data ---------------- */

export const demoVideos: KliqVideo[] = [
  {
    id: "v1",
    author: { id: "u1", username: "studio155th", displayName: "Studio 155th", verified: true },
    title: "Building Kliq365: the creator-first platform tour",
    description:
      "A full walkthrough of the new Kliq365 — feed, reels, kliqs, earnings and now KliqTube.",
    hlsUrl: undefined,
    mp4Url: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    posterUrl:
      "https://images.unsplash.com/photo-1492724441997-5dc865305da7?w=1080&auto=format&fit=crop",
    durationSeconds: 615,
    viewsCount: 128400,
    likesCount: 9120,
    commentsCount: 412,
    createdAt: iso(600),
    likedByMe: false,
    status: "ready",
    visibility: "public",
  },
  {
    id: "v2",
    author: { id: "u2", username: "nyc.creator", displayName: "NYC Creator" },
    title: "Shooting golden hour in Harlem — full BTS",
    description: "Gear, settings and the walk-and-talk that got 1.2M views.",
    mp4Url: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    posterUrl:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1080&auto=format&fit=crop",
    durationSeconds: 842,
    viewsCount: 54210,
    likesCount: 3310,
    commentsCount: 188,
    createdAt: iso(2400),
    likedByMe: true,
    status: "ready",
    visibility: "public",
  },
  {
    id: "v3",
    author: { id: "u3", username: "thekliqshow", displayName: "The Kliq Show", verified: true },
    title: "Episode 12 — creators who left the big platforms",
    description: "Three creators explain why they moved their audience to Kliq365.",
    mp4Url: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    posterUrl:
      "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=1080&auto=format&fit=crop",
    durationSeconds: 1980,
    viewsCount: 22890,
    likesCount: 1740,
    commentsCount: 96,
    createdAt: iso(5200),
    likedByMe: false,
    status: "ready",
    visibility: "public",
  },
];

export const demoVideoComments: KliqVideoComment[] = [
  {
    id: "vc1",
    videoId: "v1",
    author: { id: "u4", username: "beatsbyk", displayName: "Beats by K" },
    text: "The upload flow is smoother than anything else I use. 🔥",
    createdAt: iso(120),
    likesCount: 42,
  },
  {
    id: "vc2",
    videoId: "v2",
    author: { id: "u5", username: "chef.mari", displayName: "Chef Mari" },
    text: "That 85mm at golden hour is unbeatable.",
    createdAt: iso(300),
    likesCount: 17,
  },
];

export const demoChannels: KliqChannel[] = [
  {
    id: "u1",
    username: "studio155th",
    displayName: "Studio 155th",
    verified: true,
    bio: "Building Kliq365 in public.",
    subscribersCount: 48210,
    videosCount: 64,
    totalViews: 2840000,
    subscribed: true,
  },
  {
    id: "u2",
    username: "nyc.creator",
    displayName: "NYC Creator",
    bio: "Street photography, every evening.",
    subscribersCount: 12980,
    videosCount: 31,
    totalViews: 740000,
    subscribed: false,
  },
];

/* ---------------- Dating demo data ---------------- */

const duser = (id: string, username: string, displayName: string, verified = false) => ({
  id,
  username,
  displayName,
  verified,
});

export const demoDatingDeck: KliqDatingProfile[] = [
  {
    user: duser("d1", "aria.james", "Aria James", true),
    age: 27,
    location: "Brooklyn, NY",
    bio: "Gallery weekends, rooftop films, and I make a mean shakshuka. Looking for someone who laughs easily.",
    photos: [
      "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=1080&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=1080&auto=format&fit=crop",
    ],
    interests: ["Art", "Film", "Cooking", "Travel"],
    distanceMiles: 3,
    lookingFor: "Long-term",
    verified: true,
    compatibilityPct: 92,
  },
  {
    user: duser("d2", "marcus.lee", "Marcus Lee"),
    age: 30,
    location: "Harlem, NY",
    bio: "Producer by day, runner by morning. Sundays are for vinyl and brunch.",
    photos: [
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=1080&auto=format&fit=crop",
    ],
    interests: ["Music", "Running", "Food"],
    distanceMiles: 5,
    lookingFor: "Something real",
    verified: false,
    compatibilityPct: 84,
  },
  {
    user: duser("d3", "sofia.reyes", "Sofia Reyes", true),
    age: 26,
    location: "Queens, NY",
    bio: "Nurse, salsa dancer, dog mom to Luna. Swipe right if you can keep up on the dance floor.",
    photos: [
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=1080&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1080&auto=format&fit=crop",
    ],
    interests: ["Dancing", "Dogs", "Hiking"],
    distanceMiles: 7,
    lookingFor: "Long-term",
    verified: true,
    compatibilityPct: 88,
  },
  {
    user: duser("d4", "dev.park", "Dev Park"),
    age: 29,
    location: "Jersey City, NJ",
    bio: "Climbing gyms, indie coffee, road trips with no plan. Tell me your favorite view.",
    photos: [
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=1080&auto=format&fit=crop",
    ],
    interests: ["Climbing", "Coffee", "Road trips"],
    distanceMiles: 9,
    lookingFor: "See where it goes",
    verified: false,
    compatibilityPct: 76,
  },
  {
    user: duser("d5", "maya.b", "Maya B", true),
    age: 28,
    location: "Manhattan, NY",
    bio: "Chef. I will absolutely judge your knife skills and then cook you dinner anyway.",
    photos: [
      "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=1080&auto=format&fit=crop",
    ],
    interests: ["Food", "Wine", "Travel"],
    distanceMiles: 4,
    lookingFor: "Long-term",
    verified: true,
    compatibilityPct: 90,
  },
];

export const demoMatches: KliqMatch[] = [
  {
    id: "m1",
    user: duser("d6", "lena.k", "Lena K", true),
    photoUrl:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop",
    matchedAt: iso(1400),
    lastMessage: "That gallery idea sounds perfect 😊",
    lastMessageAt: iso(65),
    unreadCount: 2,
  },
  {
    id: "m2",
    user: duser("d7", "jordan.t", "Jordan T"),
    photoUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop",
    matchedAt: iso(4300),
    unreadCount: 0,
  },
];

export const demoMatchMessages: KliqMatchMessage[] = [
  {
    id: "mm1",
    matchId: "m1",
    author: duser("d6", "lena.k", "Lena K", true),
    text: "Hey! Loved your photo from the rooftop series 📸",
    createdAt: iso(180),
    mine: false,
  },
  {
    id: "mm2",
    matchId: "m1",
    author: duser("me", "you", "You", true),
    text: "Thank you! That night was unreal. I saw you shoot film too?",
    createdAt: iso(120),
    mine: true,
  },
  {
    id: "mm3",
    matchId: "m1",
    author: duser("d6", "lena.k", "Lena K", true),
    text: "That gallery idea sounds perfect 😊",
    createdAt: iso(65),
    mine: false,
  },
];

export const demoDatingPrefs: KliqDatingPrefs = {
  minAge: 24,
  maxAge: 34,
  maxDistanceMiles: 25,
  showMe: "everyone",
};

/* ---------------- Radio demo data ---------------- */

export const demoStations: KliqStation[] = [
  {
    id: "st1",
    slug: "kliq-hits",
    name: "Kliq Hits",
    description: "The tracks blowing up on Kliq365 right now.",
    genre: "Top 40",
    coverUrl:
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&auto=format&fit=crop",
    streamUrl: "https://ice1.somafm.com/groovesalad-128-mp3",
    listeners: 12840,
    isLive: true,
    following: true,
    host: duser("u3", "thekliqshow", "The Kliq Show", true),
  },
  {
    id: "st2",
    slug: "late-night-lofi",
    name: "Late Night Lo-Fi",
    description: "Beats to study, code, and wind down to.",
    genre: "Lo-Fi",
    coverUrl:
      "https://images.unsplash.com/photo-1493246507139-91e8fad9978e?w=800&auto=format&fit=crop",
    streamUrl: "https://ice1.somafm.com/dronezone-128-mp3",
    listeners: 4210,
    isLive: true,
    following: false,
    host: duser("u4", "beatsbyk", "Beats by K"),
  },
  {
    id: "st3",
    slug: "underground",
    name: "The Underground",
    description: "Unsigned and independent artists only. Submit your demo.",
    genre: "Indie",
    coverUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop",
    streamUrl: "https://ice1.somafm.com/indiepop-128-mp3",
    listeners: 1830,
    isLive: true,
    following: false,
  },
  {
    id: "st4",
    slug: "morning-drive",
    name: "Morning Drive",
    description: "News, hot takes and creator interviews every weekday.",
    genre: "Talk",
    coverUrl:
      "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&auto=format&fit=crop",
    streamUrl: undefined,
    listeners: 0,
    isLive: false,
    following: false,
    host: duser("u1", "studio155th", "Studio 155th", true),
  },
];

/* ---------------- Games demo data ---------------- */

export const demoGames: KliqGame[] = [
  {
    id: "g1",
    slug: "pulse",
    title: "Pulse",
    description: "Tap the beat. Miss three and you're out.",
    coverUrl:
      "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop",
    category: "Rhythm",
    playersCount: 48200,
    myBestScore: 12400,
  },
  {
    id: "g2",
    slug: "neon-runner",
    title: "Neon Runner",
    description: "Endless runner through the Kliq city grid.",
    coverUrl:
      "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop",
    category: "Arcade",
    playersCount: 31500,
  },
  {
    id: "g3",
    slug: "wordforge",
    title: "Wordforge",
    description: "Daily word battles against your followers.",
    coverUrl:
      "https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&auto=format&fit=crop",
    category: "Puzzle",
    playersCount: 19800,
    myBestScore: 820,
  },
  {
    id: "g4",
    slug: "stack",
    title: "Stack",
    description: "Precision tower stacking. One pixel off and it falls.",
    coverUrl:
      "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=800&auto=format&fit=crop",
    category: "Arcade",
    playersCount: 27400,
  },
];

export const demoLeaderboards: Record<string, KliqLeaderboardEntry[]> = {
  pulse: [
    { rank: 1, user: duser("gu1", "aria.plays", "AriaPlays", true), score: 98210, me: false },
    { rank: 2, user: duser("gu2", "tekno", "Tekno"), score: 87400, me: false },
    { rank: 3, user: duser("gu3", "maya.b", "Maya B", true), score: 80150, me: false },
    { rank: 4, user: duser("me", "you", "You", true), score: 12400, me: true },
  ],
  "neon-runner": [
    { rank: 1, user: duser("gu2", "tekno", "Tekno"), score: 340200, me: false },
    { rank: 2, user: duser("gu4", "lena.k", "Lena K", true), score: 298400, me: false },
    { rank: 3, user: duser("gu1", "aria.plays", "AriaPlays", true), score: 250010, me: false },
  ],
  wordforge: [
    { rank: 1, user: duser("gu3", "maya.b", "Maya B", true), score: 4120, me: false },
    { rank: 2, user: duser("me", "you", "You", true), score: 820, me: true },
  ],
  stack: [
    { rank: 1, user: duser("gu4", "lena.k", "Lena K", true), score: 512, me: false },
    { rank: 2, user: duser("gu2", "tekno", "Tekno"), score: 498, me: false },
  ],
};

export const demoChallenges: KliqChallenge[] = [
  {
    id: "c1",
    game: demoGames[0]!,
    from: duser("gu1", "aria.plays", "AriaPlays", true),
    to: duser("me", "you", "You", true),
    status: "pending",
    fromScore: 98210,
    createdAt: iso(300),
  },
  {
    id: "c2",
    game: demoGames[2]!,
    from: duser("me", "you", "You", true),
    to: duser("gu3", "maya.b", "Maya B", true),
    status: "accepted",
    fromScore: 820,
    toScore: 910,
    createdAt: iso(1400),
  },
];

/* ================= Events ================= */

export const demoEvents: KliqEvent[] = [
  {
    id: "ev1",
    slug: "kliq365-creator-summit",
    title: "Kliq365 Creator Summit",
    description:
      "A full day with the creators building the next wave — studio sessions, monetization workshops, and a live taping of The Kliq Show.",
    coverUrl:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1400&auto=format&fit=crop",
    startsAt: new Date(now + 6 * 86_400_000).toISOString(),
    venue: "Brooklyn Expo Center",
    city: "New York, NY",
    isOnline: false,
    category: "Creators",
    currency: "USD",
    attendeesCount: 812,
    capacity: 1200,
    host: { id: "u1", username: "studio155th", displayName: "Studio 155th", verified: true },
    rsvped: false,
    ticketTypes: [
      { id: "tt1", name: "General", priceCents: 4900, remaining: 240 },
      { id: "tt2", name: "Creator Pass", priceCents: 12900, remaining: 48 },
    ],
  },
  {
    id: "ev2",
    slug: "night-shoot-workshop",
    title: "Night Shoot Workshop",
    description:
      "Hands-on low-light photography walk through the city with pro lighting kits provided.",
    coverUrl:
      "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1400&auto=format&fit=crop",
    startsAt: new Date(now + 2 * 86_400_000).toISOString(),
    venue: "Downtown Studio Loft",
    city: "Chicago, IL",
    isOnline: false,
    category: "Photo",
    currency: "USD",
    attendeesCount: 64,
    capacity: 80,
    host: { id: "u2", username: "nyc.creator", displayName: "NYC Creator" },
    rsvped: true,
    ticketTypes: [{ id: "tt3", name: "Workshop seat", priceCents: 3500, remaining: 16 }],
  },
  {
    id: "ev3",
    slug: "kliq-live-q-and-a",
    title: "Kliq Live: Product Q&A",
    description: "Online-only session with the Kliq365 product team. Bring your questions.",
    coverUrl:
      "https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=1400&auto=format&fit=crop",
    startsAt: new Date(now + 86_400_000).toISOString(),
    venue: "Kliq365 Live",
    city: "Online",
    isOnline: true,
    category: "Community",
    currency: "USD",
    attendeesCount: 2310,
    capacity: 5000,
    host: { id: "u3", username: "thekliqshow", displayName: "The Kliq Show", verified: true },
    rsvped: false,
    ticketTypes: [{ id: "tt4", name: "Free access", priceCents: 0, remaining: 2690 }],
  },
];

export const demoTickets: KliqTicket[] = [
  {
    id: "tk1",
    eventId: "ev2",
    eventTitle: "Night Shoot Workshop",
    ticketTypeName: "Workshop seat",
    code: "KLQ-8FJ2-21XQ",
    purchasedAt: iso(4000),
  },
];

/* ================= Jobs & collabs ================= */

export const demoJobs: KliqJob[] = [
  {
    id: "jb1",
    slug: "senior-video-editor",
    title: "Senior Video Editor",
    org: "Studio 155th",
    type: "Full-time",
    location: "New York, NY",
    remote: true,
    payRange: "$85k – $110k",
    tags: ["Premiere", "Short-form", "Color"],
    description:
      "Own the edit for our flagship weekly series and the short-form cutdowns that feed the channel.",
    postedAt: iso(180),
    applied: false,
    poster: { id: "u1", username: "studio155th", displayName: "Studio 155th", verified: true },
  },
  {
    id: "jb2",
    slug: "brand-collab-skincare",
    title: "Paid brand collab — skincare launch",
    org: "Lumen Beauty",
    type: "Paid gig",
    location: "Remote",
    remote: true,
    payRange: "$1,500 / deliverable",
    tags: ["Reels", "UGC", "Beauty"],
    description:
      "Looking for 5 creators to produce 2 vertical videos each for a spring launch. Usage: 90 days paid social.",
    postedAt: iso(600),
    applied: false,
    poster: { id: "u4", username: "lumen.beauty", displayName: "Lumen Beauty" },
  },
  {
    id: "jb3",
    slug: "co-host-podcast",
    title: "Co-host wanted — culture podcast",
    org: "The Kliq Show",
    type: "Collab",
    location: "Chicago, IL",
    remote: false,
    payRange: "Revenue split",
    tags: ["Podcast", "Culture", "Weekly"],
    description:
      "Weekly 60-minute show. Split ad revenue 50/50, studio and production covered.",
    postedAt: iso(1400),
    applied: true,
    poster: { id: "u3", username: "thekliqshow", displayName: "The Kliq Show", verified: true },
  },
];

/* ================= Polls & Q&A ================= */

export const demoPolls: KliqPoll[] = [
  {
    id: "pl1",
    author: { id: "u1", username: "studio155th", displayName: "Studio 155th", verified: true },
    question: "What should we build into Kliq365 next?",
    options: [
      { id: "o1", label: "Group video rooms", votes: 412 },
      { id: "o2", label: "Creator storefronts", votes: 289 },
      { id: "o3", label: "Desktop studio app", votes: 174 },
    ],
    totalVotes: 875,
    endsAt: new Date(now + 2 * 86_400_000).toISOString(),
    createdAt: iso(300),
  },
  {
    id: "pl2",
    author: { id: "u2", username: "nyc.creator", displayName: "NYC Creator" },
    question: "Best time for the weekly live shoot?",
    options: [
      { id: "o4", label: "Golden hour", votes: 631 },
      { id: "o5", label: "Blue hour", votes: 402 },
      { id: "o6", label: "Late night", votes: 118 },
    ],
    totalVotes: 1151,
    endsAt: new Date(now + 86_400_000).toISOString(),
    createdAt: iso(900),
    myVoteOptionId: "o4",
  },
];

export const demoQuestions: KliqQuestion[] = [
  {
    id: "q1",
    author: { id: "u5", username: "mia.films", displayName: "Mia Films" },
    text: "How do payouts work once monetization is switched on?",
    createdAt: iso(120),
    answer:
      "Payouts run weekly once your balance clears $50. You'll see the request button in Earn.",
    answeredAt: iso(90),
    upvotes: 74,
    upvotedByMe: false,
  },
  {
    id: "q2",
    author: { id: "u6", username: "dev.jay", displayName: "Jay" },
    text: "Will there be an API for scheduling posts?",
    createdAt: iso(45),
    upvotes: 51,
    upvotedByMe: true,
  },
];

/* ================= Trust & verification ================= */

export const demoTrust: KliqTrust = {
  level: "basic",
  score: 62,
  pendingReview: false,
  checks: [
    { id: "email", label: "Email confirmed", description: "Your sign-in email is verified.", done: true },
    { id: "phone", label: "Phone confirmed", description: "Adds a second recovery factor.", done: true },
    { id: "id", label: "Government ID", description: "Required for the verified badge.", done: false },
    { id: "activity", label: "90 days active", description: "Consistent posting history.", done: true },
    { id: "strikes", label: "No policy strikes", description: "Clean record for 6 months.", done: true },
    { id: "2fa", label: "Two-factor login", description: "Protects your account and badge.", done: false },
  ],
};

/* ================= Badges & achievements ================= */

export const demoAchievements: KliqAchievements = {
  streakDays: 23,
  level: { level: 7, title: "Rising Creator", xp: 3420, xpToNext: 5000 },
  badges: [
    { id: "b1", name: "First 1k", description: "Reach 1,000 followers", tier: "silver", progress: 1000, goal: 1000, earnedAt: iso(9000) },
    { id: "b2", name: "Daily Driver", description: "Post 30 days in a row", tier: "bronze", progress: 23, goal: 30 },
    { id: "b3", name: "Go Live", description: "Stream 10 live sessions", tier: "gold", progress: 6, goal: 10 },
    { id: "b4", name: "Community Builder", description: "Grow a Kliq to 500 members", tier: "gold", progress: 318, goal: 500 },
    { id: "b5", name: "Top Earner", description: "Earn $1,000 from supporters", tier: "legend", progress: 640, goal: 1000 },
    { id: "b6", name: "Helpful", description: "Answer 25 questions", tier: "bronze", progress: 25, goal: 25, earnedAt: iso(2000) },
  ],
};

/* ================= Camera effects ================= */

export const demoEffects: KliqEffect[] = [
  { id: "none", name: "None", cssFilter: "none" },
  { id: "film", name: "Film 35", cssFilter: "contrast(1.15) saturate(1.1) sepia(0.12)" },
  { id: "noir", name: "Noir", cssFilter: "grayscale(1) contrast(1.3)" },
  { id: "neon", name: "Neon", cssFilter: "saturate(1.6) hue-rotate(-15deg) contrast(1.1)", overlay: "linear-gradient(135deg, rgba(255,0,128,0.22), rgba(0,180,255,0.22))" },
  { id: "gold", name: "Gold hour", cssFilter: "saturate(1.25) brightness(1.05)", overlay: "linear-gradient(180deg, rgba(255,176,64,0.20), rgba(255,64,128,0.10))" },
  { id: "frost", name: "Frost", cssFilter: "brightness(1.1) saturate(0.8) hue-rotate(180deg)" },
  { id: "vhs", name: "VHS", cssFilter: "contrast(1.25) saturate(1.4) blur(0.3px)", overlay: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 4px)" },
];

/* ================= News & announcements ================= */

export const demoAnnouncements: KliqAnnouncement[] = [
  {
    id: "an1",
    title: "Creator payouts are now weekly",
    body: "Balances over $50 now clear every Friday instead of monthly. Nothing to switch on — the faster schedule applies to every creator account automatically.",
    category: "Product",
    coverUrl:
      "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=1400&auto=format&fit=crop",
    publishedAt: iso(120),
    pinned: true,
    author: { id: "u1", username: "studio155th", displayName: "Kliq365 Team", verified: true },
    readByMe: false,
  },
  {
    id: "an2",
    title: "Safer Kliqs: new moderation tools",
    body: "Moderators can now review reports in a single queue, mute members for a set time, and require approval for first posts.",
    category: "Safety",
    publishedAt: iso(2600),
    pinned: false,
    author: { id: "u1", username: "studio155th", displayName: "Kliq365 Team", verified: true },
    readByMe: true,
  },
  {
    id: "an3",
    title: "Kliq365 apps are coming to phones",
    body: "The installable web app is live today, with App Store and Play Store builds in testing. Add Kliq365 to your home screen from the browser menu.",
    category: "Release",
    coverUrl:
      "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=1400&auto=format&fit=crop",
    publishedAt: iso(5400),
    pinned: false,
    author: { id: "u3", username: "thekliqshow", displayName: "The Kliq Show", verified: true },
    readByMe: true,
  },
];
