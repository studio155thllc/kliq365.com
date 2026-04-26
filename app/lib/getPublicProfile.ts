export type PublicProfile = {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  coverImageUrl: string;
  location?: string;
  categories: string[];
  isPublic: boolean;
  isIndexable: boolean;
  followersCount: number;
  liveStatus: 'live' | 'offline';
  posts: { id: string; title: string; excerpt: string }[];
  videos: { id: string; title: string; duration: string }[];
  marketplaceItems: { id: string; title: string; price: string }[];
  socialLinks: { label: string; url: string }[];
};

function toPublicProfile(user: {
  username: string;
  name?: string | null;
  full_name?: string | null;
  bio?: string | null;
  avatar?: string | null;
  cover_image_url?: string | null;
  location?: string | null;
  categories?: string[] | null;
  is_public?: boolean | null;
  is_indexable?: boolean | null;
  followers_count?: number | null;
}): PublicProfile {
  return {
    username: user.username,
    displayName: user.full_name || user.name || user.username,
    bio: user.bio || '',
    avatarUrl: user.avatar || '/kliq365_logo.png',
    coverImageUrl: user.cover_image_url || '/kliq365_mascot.png',
    location: user.location || undefined,
    categories: Array.isArray(user.categories) ? user.categories : [],
    isPublic: user.is_public !== false,
    isIndexable: user.is_indexable !== false,
    followersCount: typeof user.followers_count === 'number' ? user.followers_count : 0,
    liveStatus: 'offline',
    posts: [],
    videos: [],
    marketplaceItems: [],
    socialLinks: [],
  };
}

export async function getPublicProfile(rawUsername: string): Promise<PublicProfile | null> {
  const normalized = (rawUsername || '').trim().replace(/^@/, '').toLowerCase();
  if (!normalized) return null;
  if (process.env.ENABLE_PUBLIC_PROFILES !== 'true') return null;

  // Strictly real-data only: if database client is unavailable, return null.
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    try {
      const user = await prisma.user.findUnique({
        where: { username: normalized },
        select: {
          username: true,
          name: true,
          full_name: true,
          bio: true,
          avatar: true,
          cover_image_url: true,
          location: true,
          categories: true,
          is_public: true,
          is_indexable: true,
          followers_count: true,
        },
      });
      if (!user) return null;
      return toPublicProfile(user);
    } finally {
      await prisma.$disconnect();
    }
  } catch {
    return null;
  }
}
