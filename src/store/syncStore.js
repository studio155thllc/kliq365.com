import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { PLACEHOLDER_AVATAR, getFriendUsernames } from '@/data';
import { createDefaultProfileShowcase } from '@/types/profileShowcase';
import { fetchPostEntities } from '@/api/postsApi';

// Guest placeholder until user registers or logs in
const defaultUser = {
  id: 'guest',
  username: '',
  name: 'Guest',
  avatar: PLACEHOLDER_AVATAR,
  email: '',
  role: 'user',
  verified: false,
  followers: 0,
  following: 0,
  posts: 0,
  bio: '',
  location: '',
  website: '',
  coverPhoto: '',
};

// Global sync store for desktop and mobile synchronization
export const useSyncStore = create(
  persist(
    (set, get) => ({
      // User data - guest until login/register
      user: defaultUser,

      // Real users from IndexedDB (for discover/suggestions when no mocks)
      realUsers: [],
      
      // Posts data (user-created, stored locally)
      posts: [],

      // Remote posts from backend API (not persisted)
      remotePosts: [],
      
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
        // Session mode controls how the app behaves: explore | deep | create
        sessionMode: 'explore',
      },

      // Liked post IDs (persists across refresh - for sample posts & store posts)
      likedPostIds: [],

      // Session stats (not persisted – fresh per load). "Time well spent" metrics.
      sessionStats: {
        startedAt: typeof Date.now === 'function' ? Date.now() : 0,
        mode: 'explore',
        minutesByMode: { explore: 0, deep: 0, create: 0 },
        postsCreatedThisSession: 0,
      },

      // Comments per post: { [postId]: [{ id, user: { name, username, avatar }, text, timestamp, createdAt }] }
      postComments: {},

      // Users the current user follows (friends) - messages only from these users
      followingUsernames: [],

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
        followingUsernames: [],
      }),

      addRealUser: (user) => set((state) => ({
        realUsers: [...(state.realUsers || []).filter((u) => u.id !== user.id), user],
      })),
      setRealUsers: (users) => set({ realUsers: users || [] }),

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

      setRemotePosts: (remotePosts) => set({ remotePosts }),
      
      updatePost: (postId, updates) => set((state) => ({
        posts: state.posts.map(p => 
          p.id === postId ? { ...p, ...updates } : p
        )
      })),

      addComment: (postId, comment) => set((state) => {
        const existingComments = state.postComments || {};
        const list = existingComments[postId] || [];

        const normalizedUser = {
          name: comment.user?.name ?? '',
          username: comment.user?.username ?? '',
          avatar: comment.user?.avatar ?? PLACEHOLDER_AVATAR,
        };

        const normalized = {
          id: comment.id || `c-${Date.now()}-${list.length}`,
          text: comment.text ?? '',
          user: normalizedUser,
          timestamp: comment.timestamp || 'Just now',
          createdAt: comment.createdAt || Date.now(),
        };

        const nextComments = {
          ...existingComments,
          [postId]: [...list, normalized],
        };

        const localPost = state.posts.find((p) => p.id === postId);
        const remotePost = (state.remotePosts || []).find((p) => p.id === postId);
        const baseCount = (localPost?.comments ?? remotePost?.comments ?? 0);
        const newCount = baseCount + 1;

        return {
          postComments: nextComments,
          posts: state.posts.map((p) =>
            p.id === postId ? { ...p, comments: newCount } : p
          ),
          remotePosts: (state.remotePosts || []).map((p) =>
            p.id === postId ? { ...p, comments: newCount } : p
          ),
        };
      }),
      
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

      setSessionMode: (mode) => set((state) => {
        const now = Date.now();
        const prev = state.sessionStats || { startedAt: now, mode: 'explore', minutesByMode: { explore: 0, deep: 0, create: 0 }, postsCreatedThisSession: 0 };
        const elapsedMin = (now - (prev.startedAt || now)) / 60000;
        const currentMode = state.settings?.sessionMode || prev.mode || 'explore';
        const minutesByMode = { ...(prev.minutesByMode || { explore: 0, deep: 0, create: 0 }) };
        if (currentMode && typeof minutesByMode[currentMode] === 'number') {
          minutesByMode[currentMode] = (minutesByMode[currentMode] || 0) + elapsedMin;
        }
        return {
          settings: { ...state.settings, sessionMode: mode },
          sessionStats: { ...prev, startedAt: now, mode, minutesByMode },
        };
      }),
      recordSessionMinutes: () => set((state) => {
        const now = Date.now();
        const prev = state.sessionStats || { startedAt: now, mode: 'explore', minutesByMode: { explore: 0, deep: 0, create: 0 }, postsCreatedThisSession: 0 };
        const currentMode = state.settings?.sessionMode || prev.mode || 'explore';
        const elapsedMin = (now - (prev.startedAt || now)) / 60000;
        const minutesByMode = { ...(prev.minutesByMode || { explore: 0, deep: 0, create: 0 }) };
        if (currentMode && typeof minutesByMode[currentMode] === 'number') {
          minutesByMode[currentMode] = (minutesByMode[currentMode] || 0) + elapsedMin;
        }
        return { sessionStats: { ...prev, startedAt: now, minutesByMode } };
      }),
      incrementPostsCreatedThisSession: () => set((state) => {
        const prev = state.sessionStats || { startedAt: Date.now(), mode: 'explore', minutesByMode: { explore: 0, deep: 0, create: 0 }, postsCreatedThisSession: 0 };
        return { sessionStats: { ...prev, postsCreatedThisSession: (prev.postsCreatedThisSession || 0) + 1 } };
      }),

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
      
      // Sync with server – fetches remote posts when configured
      // Disabled by default - enable when API endpoint is configured
      syncWithServer: async () => {
        // Skip API sync if endpoint is not configured to prevent CORS/503 errors
        const API_ENABLED = import.meta.env?.VITE_REMOTE_API_ENABLED === 'true';
        if (!API_ENABLED) {
          return true; // Silently skip if API is not enabled
        }
        
        try {
          const data = await fetchPostEntities();
          if (data?.posts?.length) {
            set((state) => ({ ...state, remotePosts: data.posts }));
          }
        } catch (err) {
          // Remote API not configured, offline, or endpoint doesn't exist – use local/sample data only
          // Suppress 503 (Service Unavailable) and CORS errors - these are expected if API isn't configured
          const status = err?.status;
          const message = err?.message || String(err) || '';
          if (status !== 503 && status !== 0 && !message.includes('CORS') && !message.includes('Failed to fetch')) {
            console.warn('Sync:', message);
          }
        }
        return true;
      },
    }),
    {
      name: 'kliq365-sync-storage',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
        const { remotePosts, sessionStats, ...rest } = state;
        return rest; // Don't persist remote posts or session stats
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
        if (!state.postComments || typeof state.postComments !== 'object') {
          state.postComments = {};
        }
        return state;
      },
    }
  )
);
