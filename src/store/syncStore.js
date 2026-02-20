import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { seedUsers, PLACEHOLDER_AVATAR, getFriendUsernames } from '@/data';
import { createDefaultProfileShowcase } from '@/types/profileShowcase';
import { fetchPostEntities } from '@/api/base44Posts';

// Default user: first admin from KLIQ365 community (studio155th)
const defaultSeedUser = seedUsers.find((u) => u.role === 'admin') || seedUsers[0];
const defaultUser = {
  id: defaultSeedUser.id,
  username: defaultSeedUser.username,
  name: defaultSeedUser.displayName || defaultSeedUser.name,
  avatar: defaultSeedUser.avatar || PLACEHOLDER_AVATAR,
  email: defaultSeedUser.email || `${defaultSeedUser.username}@kliq365.com`,
  role: defaultSeedUser.role || 'user',
  verified: !!defaultSeedUser.verified,
  followers: 12400,
  following: 892,
  posts: 247,
  bio: '',
  location: '',
  website: '',
  coverPhoto: '',
};

// Global sync store for desktop and mobile synchronization
export const useSyncStore = create(
  persist(
    (set, get) => ({
      // User data - defaults to KLIQ365 admin (studio155th)
      user: defaultUser,
      
      // Posts data (user-created, stored locally)
      posts: [],

      // Base44 posts (fetched from API, not persisted)
      base44Posts: [],
      
      // Stories data
      stories: [],
      
      // Messages
      messages: [],
      
      // Notifications
      notifications: [],
      
      // Settings
      settings: {
        theme: 'dark',
        notifications: true,
        sound: true,
        language: 'en',
      },

      // Liked post IDs (persists across refresh - for sample posts & store posts)
      likedPostIds: [],

      // Users the current user follows (friends) - messages only from these users
      followingUsernames: getFriendUsernames(defaultSeedUser.username),

      // User-created groups (stream, video_chat, voice rooms)
      groups: [],

      // Chess games (recorded states, FEN, move history)
      chessGames: [],

      // Chess invites (pending friend games)
      chessInvites: [],

      // Collections (videos, music, art, photography)
      collections: {
        videos: [],
        music: [],
        art: [],
        photography: [],
      },

      // Video channels we follow (KliqTube)
      followedVideoChannels: [],

      // ProfileShowcase: pinned posts, achievements, featured assets
      profileShowcase: createDefaultProfileShowcase(defaultUser.email || `${defaultUser.username}@kliq365.com`),

      toggleLikePost: (postId) => set((state) => {
        const ids = state.likedPostIds || [];
        const has = ids.includes(postId);
        return {
          likedPostIds: has ? ids.filter(id => id !== postId) : [...ids, postId],
        };
      }),
      
      // Sync actions
      updateUser: (userData) => set((state) => ({ 
        user: { ...(state.user || defaultUser), ...userData } 
      })),

      logout: () => set({
        user: { ...defaultUser },
        followingUsernames: getFriendUsernames(defaultUser.username),
      }),

      followUser: (username) => set((state) => {
        const list = state.followingUsernames || [];
        if (list.includes(username)) return state;
        return { followingUsernames: [...list, username] };
      }),
      unfollowUser: (username) => set((state) => ({
        followingUsernames: (state.followingUsernames || []).filter((u) => u !== username),
      })),
      
      addPost: (post) => set((state) => ({ 
        posts: [post, ...state.posts] 
      })),

      setBase44Posts: (base44Posts) => set({ base44Posts }),
      
      updatePost: (postId, updates) => set((state) => ({
        posts: state.posts.map(p => 
          p.id === postId ? { ...p, ...updates } : p
        )
      })),
      
      addStory: (story) => set((state) => ({ 
        stories: [story, ...state.stories] 
      })),
      
      addMessage: (message) => set((state) => ({ 
        messages: [message, ...state.messages] 
      })),
      
      addNotification: (notification) => set((state) => ({ 
        notifications: [notification, ...state.notifications] 
      })),

      addGroup: (group) => set((state) => ({ 
        groups: [group, ...(state.groups || [])] 
      })),

      addChessGame: (game) => set((state) => ({ 
        chessGames: [game, ...(state.chessGames || [])] 
      })),

      addChessInvite: (invite) => set((state) => ({ 
        chessInvites: [invite, ...(state.chessInvites || [])] 
      })),

      addToCollection: (type, item) => set((state) => {
        const key = type in (state.collections || {}) ? type : 'videos';
        const list = (state.collections || { [key]: [] })[key] || [];
        if (list.some((x) => (x.id || x.uuid) === (item.id || item.uuid))) return state;
        return {
          collections: {
            ...(state.collections || { videos: [], music: [], art: [], photography: [] }),
            [key]: [...list, { ...item, addedAt: Date.now() }],
          },
        };
      }),
      removeFromCollection: (type, itemId) => set((state) => {
        const key = type in (state.collections || {}) ? type : 'videos';
        const list = ((state.collections || {})[key] || []).filter(
          (x) => (x.id || x.uuid) !== itemId
        );
        return {
          collections: {
            ...(state.collections || { videos: [], music: [], art: [], photography: [] }),
            [key]: list,
          },
        };
      }),

      followVideoChannel: (channelId) => set((state) => {
        const list = state.followedVideoChannels || [];
        if (list.includes(channelId)) return state;
        return { followedVideoChannels: [...list, channelId] };
      }),
      unfollowVideoChannel: (channelId) => set((state) => ({
        followedVideoChannels: (state.followedVideoChannels || []).filter((id) => id !== channelId),
      })),

      updateSettings: (newSettings) => set((state) => ({
        settings: { ...state.settings, ...newSettings }
      })),

      // ProfileShowcase actions
      updateProfileShowcase: (updates) => set((state) => ({
        profileShowcase: { ...state.profileShowcase, ...updates }
      })),
      setPinnedPosts: (postIds) => set((state) => ({
        profileShowcase: { ...state.profileShowcase, pinned_posts: postIds }
      })),
      pinPost: (postId) => set((state) => {
        const ids = state.profileShowcase?.pinned_posts || [];
        if (ids.includes(postId)) return state;
        return { profileShowcase: { ...state.profileShowcase, pinned_posts: [...ids, postId] } };
      }),
      unpinPost: (postId) => set((state) => ({
        profileShowcase: {
          ...state.profileShowcase,
          pinned_posts: (state.profileShowcase?.pinned_posts || []).filter(id => id !== postId)
        }
      })),
      addAchievement: (achievement) => set((state) => ({
        profileShowcase: {
          ...state.profileShowcase,
          achievements: [...(state.profileShowcase?.achievements || []), achievement]
        }
      })),
      setShowcaseEnabled: (enabled) => set((state) => ({
        profileShowcase: { ...state.profileShowcase, showcase_enabled: enabled }
      })),
      
      // Sync with server – fetches Base44 posts when configured
      syncWithServer: async () => {
        try {
          const data = await fetchPostEntities();
          if (data?.posts?.length) {
            set((state) => ({ ...state, base44Posts: data.posts }));
          }
        } catch (err) {
          // Base44 not configured or offline – use local/sample data only
          if (err?.status !== 503) console.warn('Sync:', err?.message || err);
        }
        return true;
      },
    }),
    {
      name: 'kliq365-sync-storage',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
        const { base44Posts, ...rest } = state;
        return rest; // Don't persist Base44 posts – fetch on sync
      },
      migrate: (persistedState, version) => {
        if (!persistedState) return undefined;
        const state = { ...persistedState };
        if (!state.user || typeof state.user !== 'object') {
          state.user = { ...defaultUser };
        } else {
          state.user = {
            id: state.user.id || defaultUser.id,
            username: state.user.username || defaultUser.username,
            name: state.user.name ?? defaultUser.name,
            avatar: state.user.avatar || defaultUser.avatar,
            email: state.user.email || defaultUser.email,
            role: state.user.role || defaultUser.role,
            verified: !!state.user.verified,
            followers: state.user.followers ?? defaultUser.followers,
            following: state.user.following ?? defaultUser.following,
            posts: state.user.posts ?? defaultUser.posts,
            bio: state.user.bio ?? '',
            location: state.user.location ?? '',
            website: state.user.website ?? '',
            coverPhoto: state.user.coverPhoto ?? '',
            ...state.user,
          };
        }
        if (!state.followingUsernames || !Array.isArray(state.followingUsernames)) {
          state.followingUsernames = getFriendUsernames(state.user?.username) || [];
        }
        if (!state.collections || typeof state.collections !== 'object') {
          state.collections = { videos: [], music: [], art: [], photography: [] };
        }
        if (!state.profileShowcase || typeof state.profileShowcase !== 'object') {
          const userEmail = state.user?.email || (state.user?.username ? `${state.user.username}@kliq365.com` : 'user@kliq365.com');
          state.profileShowcase = createDefaultProfileShowcase(userEmail);
        }
        if (!state.followedVideoChannels || !Array.isArray(state.followedVideoChannels)) {
          state.followedVideoChannels = [];
        }
        if (!state.likedPostIds || !Array.isArray(state.likedPostIds)) {
          state.likedPostIds = [];
        }
        return state;
      },
    }
  )
);
