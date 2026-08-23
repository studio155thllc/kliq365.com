import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { PLACEHOLDER_AVATAR, getFriendUsernames } from '@/data';
import { createDefaultProfileShowcase } from '@/types/profileShowcase';
import { fetchPostEntities, fetchUsersList, createPostEntity } from '@/api/postsApi';
import { getApiBaseUrl } from '@/api/standaloneClient';
import { queryClientInstance } from '@/lib/query-client';

const FEED_PAGE_SIZE = 20;

/** Dedupe posts by id, prefer first occurrence (remote usually listed first). */
function dedupePostsById(list) {
  const seen = new Set();
  const out = [];
  for (const p of list) {
    if (!p || p.id == null) continue;
    const id = String(p.id);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(p);
  }
  return out;
}

function isRemoteApiEnabled() {
  const explicitlyOff = import.meta.env?.VITE_REMOTE_API_ENABLED === 'false';
  const explicitlyOn = import.meta.env?.VITE_REMOTE_API_ENABLED === 'true';
  const apiUrl = import.meta.env?.VITE_API_URL;
  const hasExplicitApiUrl = typeof apiUrl === 'string' && apiUrl.trim().length > 0;
  const isProdBuild = import.meta.env.PROD === true;
  return (
    !explicitlyOff &&
    (explicitlyOn || hasExplicitApiUrl || import.meta.env.DEV === true || isProdBuild)
  );
}

/** Single in-flight sync so App interval + hydrate + React Query don't double-fetch. */
let syncInFlight = null;

/**
 * Bumped on every logout so in-flight hydrate/auth.me cannot resurrect the prior user.
 * Module-level (not in zustand) so it survives store resets and is sync-checked.
 */
let authSessionEpoch = 0;

export function getAuthSessionEpoch() {
  return authSessionEpoch;
}

function bumpAuthSessionEpoch() {
  authSessionEpoch += 1;
  return authSessionEpoch;
}

const ENTERED_KEY = 'kliq365-has-entered';
const SYNC_STORAGE_KEY = 'kliq365-sync-storage';

/** Map Mongo/API post shape → feed shape (DesktopApp / MobileApp expect `user`, `createdAt`, `media[]`). */
function normalizeApiPostForFeed(p) {
  if (!p || typeof p !== 'object') return null;
  const username =
    p.author_username ||
    p.user?.username ||
    (typeof p.author_email === 'string' ? p.author_email.split('@')[0] : '') ||
    'user';
  const name = p.author_name || p.user?.name || username;
  let createdAt = 0;
  if (p.createdAt != null && typeof p.createdAt === 'number') {
    createdAt = p.createdAt;
  } else if (p.created_at) {
    const t = Date.parse(p.created_at);
    createdAt = Number.isNaN(t) ? 0 : t;
  }
  if (!createdAt) createdAt = Date.now();

  const media = Array.isArray(p.media)
    ? p.media.map((m) =>
        typeof m === 'string'
          ? { url: m, type: 'image' }
          : { url: m?.url || '', type: m?.type || 'image' }
      )
    : [];

  const id = p.id != null ? String(p.id) : p._id != null ? String(p._id) : `post-${createdAt}`;
  const contentRaw = p.content != null ? p.content : p.text;
  const content = contentRaw != null ? String(contentRaw) : '';

  return {
    ...p,
    id,
    content,
    createdAt,
    user: p.user || {
      username,
      name,
      avatar: p.author_avatar || p.user?.avatar || PLACEHOLDER_AVATAR,
      verified: !!(p.author_verified ?? p.user?.verified),
      badge: p.author_badge ?? p.user?.badge,
    },
    media,
    likes: p.likes ?? 0,
    comments: p.comments ?? 0,
  };
}

/** Map `/api/auth/me` and `/api/users` entries into syncStore `user` / `realUsers` shape. */
function mapApiUserToSync(u) {
  if (!u || typeof u !== 'object') return null;
  return {
    id: u.id,
    username: u.username || u.email?.split('@')[0] || 'user',
    name: u.name || u.full_name || u.username || 'User',
    email: u.email || '',
    avatar: u.avatar || PLACEHOLDER_AVATAR,
    role: u.role || 'user',
    verified: !!u.verified,
    followers: u.followers ?? 0,
    following: u.following ?? 0,
    posts: u.posts ?? 0,
    bio: u.bio ?? '',
    location: u.location ?? '',
    website: u.website ?? '',
    coverPhoto: u.coverPhoto ?? '',
    isActive: true,
    lastActive: new Date().toISOString(),
  };
}

function mergeRealUsersByUsername(existing, incoming) {
  const map = new Map();
  for (const u of existing || []) {
    if (u?.username) map.set(String(u.username).toLowerCase(), { ...u });
  }
  for (const u of incoming || []) {
    if (!u?.username) continue;
    const k = String(u.username).toLowerCase();
    const prev = map.get(k);
    map.set(k, prev ? { ...prev, ...u } : u);
  }
  return [...map.values()];
}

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

const AUTH_TOKEN_KEY = 'auth_token';

function hasAuthToken() {
  try {
    return typeof localStorage !== 'undefined' && !!localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return false;
  }
}

function clearAuthToken() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

function isGuestUser(user) {
  const id = user?.id;
  return !id || id === 'guest';
}

/**
 * Persisted `user` is only a real session when a JWT exists.
 * Offline-local ids must not keep someone "logged in" after logout / without a password.
 */
function shouldKeepPersistedSessionUser(user) {
  if (isGuestUser(user)) return false;
  return hasAuthToken();
}

function toSessionUser(userData = {}) {
  const avatarRaw = userData.avatar;
  const avatar =
    typeof avatarRaw === 'string' && avatarRaw.trim()
      ? avatarRaw.trim()
      : (PLACEHOLDER_AVATAR || '');
  return {
    ...defaultUser,
    ...userData,
    id: userData.id || defaultUser.id,
    username: userData.username ?? defaultUser.username,
    name: userData.name ?? defaultUser.name,
    avatar,
    email: userData.email ?? defaultUser.email,
    role: userData.role || defaultUser.role,
    verified: !!userData.verified,
    followers: userData.followers ?? defaultUser.followers,
    following: userData.following ?? defaultUser.following,
    posts: userData.posts ?? defaultUser.posts,
    bio: userData.bio ?? '',
    location: userData.location ?? '',
    website: userData.website ?? '',
    coverPhoto: userData.coverPhoto ?? '',
  };
}

function sanitizePersistedState(state) {
  if (!state || typeof state !== 'object') return state;
  const next = { ...state };
  if (!shouldKeepPersistedSessionUser(next.user)) {
    next.user = { ...defaultUser, avatar: PLACEHOLDER_AVATAR || '', coverPhoto: '' };
    next.followingUsernames = [];
    next.profileShowcase = createDefaultProfileShowcase('guest@kliq365.com', false);
  }
  return next;
}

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
      /** Cursor for next feed page (ISO created_at); null when exhausted / unknown */
      feedNextCursor: null,
      feedHasMore: false,
      feedLoading: false,
      feedLoadingMore: false,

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
      
      // Sync actions — partial profile edits (edit modal, photo upload)
      updateUser: (userData) => set((state) => ({
        user: { ...(state.user || defaultUser), ...userData },
      })),

      /** Full identity replace on login/register/hydrate — avoids leftover fields from prior accounts. */
      replaceUser: (userData) => set({
        user: toSessionUser(userData),
      }),

      /**
       * Full sign-out: invalidate in-flight hydrate, clear JWT + entered flag + persist,
       * reset to guest, then hard-navigate to login so password is required again.
       * @param {{ redirectTo?: string | false }} [opts] — default `/login`; `false` skips redirect
       */
      logout: (opts = {}) => {
        bumpAuthSessionEpoch();
        clearAuthToken();
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(AUTH_TOKEN_KEY);
            localStorage.removeItem(ENTERED_KEY);
          }
        } catch {
          /* ignore */
        }
        // Guest identity only — never keep prior name/username/avatar/cover in memory or persist.
        set({
          user: { ...defaultUser, avatar: PLACEHOLDER_AVATAR || '', coverPhoto: '' },
          followingUsernames: [],
          profileShowcase: createDefaultProfileShowcase('guest@kliq365.com', false),
        });
        try {
          useSyncStore.persist?.clearStorage?.();
        } catch {
          /* ignore */
        }
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(SYNC_STORAGE_KEY);
            localStorage.removeItem(AUTH_TOKEN_KEY);
            localStorage.removeItem(ENTERED_KEY);
          }
        } catch {
          /* ignore */
        }
        const redirectTo = opts.redirectTo === false ? false : (opts.redirectTo || '/login');
        if (redirectTo && typeof window !== 'undefined') {
          window.location.replace(redirectTo);
        }
      },

      addRealUser: (user) =>
        set((state) => {
          const un = (user?.username || '').toLowerCase();
          const list = state.realUsers || [];
          const withoutDup = list.filter(
            (u) => u.id !== user.id && (u.username || '').toLowerCase() !== un
          );
          return { realUsers: [...withoutDup, user] };
        }),
      setRealUsers: (users) => set({ realUsers: users || [] }),

      followUser: (username) => {
        const un = String(username || '').trim().toLowerCase();
        if (!un) return;
        set((state) => {
          const list = state.followingUsernames || [];
          if (list.includes(un)) return state;
          return { followingUsernames: [...list, un] };
        });
        queueMicrotask(async () => {
          try {
            const { apiClient } = await import('@/api/standaloneClient');
            if (!apiClient.auth.getToken()) return;
            await apiClient.social.follow(un);
          } catch (_) {
            /* offline / stub API — local follow still applies */
          }
        });
      },
      unfollowUser: (username) => {
        const un = String(username || '').trim().toLowerCase();
        set((state) => ({
          followingUsernames: (state.followingUsernames || []).filter((u) => u !== un),
        }));
        queueMicrotask(async () => {
          try {
            const { apiClient } = await import('@/api/standaloneClient');
            if (!apiClient.auth.getToken()) return;
            await apiClient.social.unfollow(un);
          } catch (_) {}
        });
      },

      /** Replace local following list from GET /api/auth/following (call after login / hydrate). */
      syncFollowingFromServer: async () => {
        if (typeof window === 'undefined') return;
        if (!hasAuthToken()) return;
        try {
          const { apiClient } = await import('@/api/standaloneClient');
          const data = await apiClient.social.getFollowing();
          const following = Array.isArray(data?.following)
            ? data.following.map((u) => String(u).toLowerCase()).filter(Boolean)
            : [];
          set({ followingUsernames: following });
        } catch (_) {
          /* guest or API unavailable */
        }
      },

      /** Load a single profile from GET /api/users into realUsers (for /user/:name when not in IndexedDB). */
      resolveProfileByUsername: async (username) => {
        const un = String(username || '').trim().toLowerCase();
        if (!un) return false;
        const state = get();
        const inList = (state.realUsers || []).some(
          (u) => (u.username || '').toLowerCase() === un
        );
        const isSelf =
          state.user?.username && (state.user.username || '').toLowerCase() === un;
        if (inList || isSelf) return true;
        if (typeof window === 'undefined') return false;
        try {
          const list = await fetchUsersList();
          const found = list.find((u) => (u.username || '').toLowerCase() === un);
          if (!found) return false;
          const mapped = mapApiUserToSync(found);
          if (mapped) get().addRealUser(mapped);
          return true;
        } catch {
          return false;
        }
      },
      
      addPost: (post) => set((state) => ({ 
        posts: [post, ...state.posts] 
      })),

      /**
       * Optimistic local add + optional backend POST (when authenticated).
       * Returns the local post; remote id may differ after sync.
       */
      publishPost: async (post) => {
        const local = {
          ...post,
          id: post.id || `post-${Date.now()}`,
          createdAt: post.createdAt || Date.now(),
        };
        set((state) => ({ posts: [local, ...state.posts] }));
        try {
          if (hasAuthToken()) {
            const created = await createPostEntity({
              content: local.content || '',
              media: Array.isArray(local.media) ? local.media : [],
              visibility: local.visibility || 'public',
            });
            const normalized = normalizeApiPostForFeed(created);
            if (normalized) {
              set((state) => ({
                posts: state.posts.filter((p) => p.id !== local.id),
                remotePosts: dedupePostsById([normalized, ...(state.remotePosts || [])]),
              }));
              queryClientInstance.setQueryData(['feed', 'posts'], (old) => {
                if (!old?.pages?.length) {
                  return {
                    pages: [{ posts: [created], nextCursor: null }],
                    pageParams: [null],
                  };
                }
                const pages = old.pages.map((page, i) =>
                  i === 0
                    ? { ...page, posts: [created, ...(page.posts || [])] }
                    : page
                );
                return { ...old, pages };
              });
              return normalized;
            }
          }
        } catch (err) {
          console.warn('publishPost: remote create failed, kept local', err?.message || err);
        }
        return local;
      },

      setRemotePosts: (remotePosts) =>
        set({ remotePosts: dedupePostsById(remotePosts || []) }),

      applyUsersFromApi: (list) => {
        const arr = Array.isArray(list) ? list : [];
        const incoming = arr.map(mapApiUserToSync).filter(Boolean);
        if (!incoming.length) return;
        set((state) => ({
          realUsers: mergeRealUsersByUsername(state.realUsers || [], incoming),
        }));
      },

      /** First page (replace). Used by sync + React Query. */
      applyFeedPage: (rawPosts, nextCursor, { append = false } = {}) => {
        const normalized = (rawPosts || []).map(normalizeApiPostForFeed).filter(Boolean);
        set((state) => {
          const merged = append
            ? dedupePostsById([...(state.remotePosts || []), ...normalized])
            : dedupePostsById(normalized);
          return {
            remotePosts: merged,
            feedNextCursor: nextCursor || null,
            feedHasMore: Boolean(nextCursor),
            feedLoading: false,
            feedLoadingMore: false,
          };
        });
      },

      loadMoreRemotePosts: async () => {
        if (!isRemoteApiEnabled()) return false;
        const { feedNextCursor, feedHasMore, feedLoadingMore, feedLoading } = get();
        if (!feedHasMore || !feedNextCursor || feedLoadingMore || feedLoading) return false;
        set({ feedLoadingMore: true });
        const cursor = feedNextCursor;
        try {
          const data = await fetchPostEntities({
            limit: FEED_PAGE_SIZE,
            cursor,
          });
          const raw = Array.isArray(data?.posts)
            ? data.posts
            : Array.isArray(data?.items)
              ? data.items
              : [];
          const nextCursor = data?.nextCursor || null;
          get().applyFeedPage(raw, nextCursor, { append: true });
          // Keep React Query infinite cache aligned so remounts don't drop pages
          queryClientInstance.setQueryData(['feed', 'posts'], (old) => {
            if (!old?.pages) {
              return {
                pages: [{ posts: raw, nextCursor }],
                pageParams: [cursor],
              };
            }
            return {
              pages: [...old.pages, { posts: raw, nextCursor }],
              pageParams: [...(old.pageParams || []), cursor],
            };
          });
          return true;
        } catch (err) {
          set({ feedLoadingMore: false });
          console.warn('loadMoreRemotePosts:', err?.message || err);
          return false;
        }
      },
      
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
      
      // Sync with server – one posts page + users in parallel; deduped in-flight.
      syncWithServer: async () => {
        if (!isRemoteApiEnabled()) return true;
        if (syncInFlight) return syncInFlight;

        syncInFlight = (async () => {
          set({ feedLoading: true });
          const postsPromise = fetchPostEntities({ limit: FEED_PAGE_SIZE })
            .then((data) => {
              const raw = Array.isArray(data?.posts)
                ? data.posts
                : Array.isArray(data?.items)
                  ? data.items
                  : [];
              get().applyFeedPage(raw, data?.nextCursor || null, { append: false });
            })
            .catch((err) => {
              set({ feedLoading: false });
              const status = err?.status;
              const message = err?.message || String(err) || '';
              if (
                status !== 503 &&
                status !== 0 &&
                !message.includes('CORS') &&
                !message.includes('Failed to fetch')
              ) {
                console.warn('Sync posts:', message);
              }
            });

          const usersPromise = (async () => {
            try {
              if (typeof window === 'undefined') return;
              const apiBase = getApiBaseUrl();
              if (!apiBase && !import.meta.env.PROD) return;
              const list = await fetchUsersList();
              const incoming = list.map(mapApiUserToSync).filter(Boolean);
              if (incoming.length) {
                set((state) => ({
                  realUsers: mergeRealUsersByUsername(state.realUsers || [], incoming),
                }));
              }
            } catch (_) {
              /* optional — static deploys / missing backend */
            }
          })();

          await Promise.all([postsPromise, usersPromise]);
          return true;
        })().finally(() => {
          syncInFlight = null;
        });

        return syncInFlight;
      },

      /**
       * Clear orphaned identity: seed/community profiles persisted as `user` without JWT.
       * Call on boot and when hydrating.
       */
      ensureSessionIntegrity: () => {
        const { user } = get();
        if (!shouldKeepPersistedSessionUser(user)) {
          const needsReset =
            !isGuestUser(user) ||
            !!(user?.avatar || user?.coverPhoto || user?.username || (user?.name && user.name !== 'Guest'));
          if (needsReset) {
            set({
              user: { ...defaultUser, avatar: PLACEHOLDER_AVATAR || '', coverPhoto: '' },
              followingUsernames: [],
              profileShowcase: createDefaultProfileShowcase('guest@kliq365.com', false),
            });
          }
          if (!hasAuthToken()) clearAuthToken();
        }
      },

      /** Restore active session into syncStore when `auth_token` exists. */
      hydrateSessionFromToken: async () => {
        if (typeof window === 'undefined') return;
        get().ensureSessionIntegrity();
        const token = localStorage.getItem(AUTH_TOKEN_KEY);
        if (!token) return;
        const epochAtStart = authSessionEpoch;
        try {
          const { apiClient } = await import('@/api/standaloneClient');
          const u = await apiClient.auth.me();
          // Logout (or token clear) won the race — do not re-apply this user.
          if (epochAtStart !== authSessionEpoch || !localStorage.getItem(AUTH_TOKEN_KEY)) {
            return;
          }
          const mapped = mapApiUserToSync(u);
          if (mapped) get().replaceUser(mapped);
          try {
            await get().syncFollowingFromServer();
          } catch (_) {
            /* following stays from persisted storage */
          }
        } catch (e) {
          if (e?.status === 401) {
            get().logout({ redirectTo: false });
          }
        }
      },
    }),
    {
      name: 'kliq365-sync-storage',
      version: 4,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
        const {
          remotePosts,
          sessionStats,
          feedNextCursor,
          feedHasMore,
          feedLoading,
          feedLoadingMore,
          ...rest
        } = state;
        return rest; // Don't persist remote feed or session stats
      },
      migrate: (persistedState, _version) => {
        if (!persistedState) return undefined;
        let state = { ...persistedState };
        if (!state.user || typeof state.user !== 'object') {
          state.user = { ...defaultUser };
        } else {
          state.user = toSessionUser(state.user);
        }
        state = sanitizePersistedState(state);
        if (!state.followingUsernames || !Array.isArray(state.followingUsernames)) {
          state.followingUsernames = getFriendUsernames(state.user?.username) || [];
        }
        state.followingUsernames = (state.followingUsernames || [])
          .map((x) => String(x).toLowerCase())
          .filter(Boolean);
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
        if (!Array.isArray(state.realUsers)) state.realUsers = [];
        if (!Array.isArray(state.posts)) state.posts = [];
        if (!Array.isArray(state.stories)) state.stories = [];
        if (!Array.isArray(state.messages)) state.messages = [];
        if (!Array.isArray(state.notifications)) state.notifications = [];
        if (!Array.isArray(state.groups)) state.groups = [];
        if (!Array.isArray(state.chessGames)) state.chessGames = [];
        if (!Array.isArray(state.chessInvites)) state.chessInvites = [];
        return state;
      },
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (!shouldKeepPersistedSessionUser(state.user)) {
          state.user = { ...defaultUser, avatar: PLACEHOLDER_AVATAR || '', coverPhoto: '' };
          state.followingUsernames = [];
          state.profileShowcase = createDefaultProfileShowcase('guest@kliq365.com', false);
        }
      },
    }
  )
);
