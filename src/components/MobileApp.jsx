import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Home, Search, PlusSquare,
  Film, User, Bell, Zap, Play, Users, Camera, Music, X, Check, Menu, ChevronLeft,
  Video, Gift, Eye, Share2, Volume2, VolumeX,
  ShoppingBag, Gamepad2, Briefcase, Calendar, Mic, Shield, Crown, LogOut, Moon, Sun, Phone, Radio
} from 'lucide-react';
import { useSyncStore } from '../store/syncStore';
import { clearAuthToken } from '@/lib/authToken';
import { authPathWithNext } from '@/lib/safeReturnUrl';
import { getUsersAsStories, seedGroups, seedJobListings } from '@/data';
import {
  fetchMessageThreads,
  fetchThreadWith,
  sendDirectMessage,
  formatMessageTime,
} from '@/api/messagesApi';
import InviteFriendsButton from '@/components/InviteFriendsButton';
import { FriendButton, FriendRequestsInbox } from '@/components/friends/FriendControls';
import PeopleYouMayKnow from '@/components/PeopleYouMayKnow';
import { useRealtime } from '@/hooks/useRealtime';
import { ProfilePhotoUpload } from './ProfilePhotoUpload';
import { EditProfileModal } from './EditProfileModal';
import { blobDisplayUrl } from '@/utils/blobDisplayUrl';
import SEOEnhanced from '@/components/SEOEnhanced';
import VirtualizedFeed from '@/components/feed/VirtualizedFeed';
import { MobileLegalFooter, MOBILE_LEGAL_FOOTER_HEIGHT_PX } from './MobileLegalFooter';
import ShellProductPanel from '@/components/shell/ShellProductPanel';
import { pathToShellTab, SHELL_PRODUCT_TABS } from '@/lib/shellRoute';

const pathToPage = pathToShellTab;

const getPostMediaUrl = (post) => {
  const m = post?.media;
  if (!m) return null;
  if (typeof m === 'string') return m;
  if (Array.isArray(m) && m.length > 0) {
    const first = m[0];
    return typeof first === 'string' ? first : first?.url ?? null;
  }
  return null;
};

const MobileApp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = pathToPage(location.pathname);
  const viewUserUsername = location.pathname.startsWith('/user/') ? location.pathname.replace(/^\/user\//, '').split('/')[0] : null;
  const chatUsername = location.pathname.startsWith('/messages/')
    ? location.pathname.replace(/^\/messages\//, '').split('/')[0]
    : null;
  const settingsTheme = useSyncStore((state) => state.settings?.theme ?? 'dark');
  const darkMode = settingsTheme === 'dark';
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [savedPosts, setSavedPosts] = useState(new Set());
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [createPostContent, setCreatePostContent] = useState('');
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [activeStory, setActiveStory] = useState(null);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupsFilter, setGroupsFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [profileRouteLoading, setProfileRouteLoading] = useState(false);
  const [profileRouteResolved, setProfileRouteResolved] = useState(false);

  const user = useSyncStore((state) => state.user);
  const isGuestSession = !user?.id || user.id === 'guest';
  const realUsers = useSyncStore((state) => state.realUsers) || [];
  const likedPostIds = useSyncStore((state) => state.likedPostIds) || [];
  const toggleLikePost = useSyncStore((state) => state.toggleLikePost);
  const postComments = useSyncStore((state) => state.postComments) || {};
  const addNotification = useSyncStore((state) => state.addNotification);
  const { lastMessage, lastNotification } = useRealtime();

  const requireAccount = (action) => {
    if (isGuestSession) {
      const next = `${location.pathname}${location.search || ''}`;
      navigate(authPathWithNext(next));
      return;
    }
    if (typeof action === 'function') action();
  };

  useEffect(() => {
    if (!lastNotification) return;
    try {
      addNotification({
        id: lastNotification.id || String(Date.now()),
        type: lastNotification.type || 'notification',
        message:
          lastNotification.message ||
          (lastNotification.type === 'new_post'
            ? `@${lastNotification.authorUsername || 'someone'} posted`
            : 'New notification'),
        created_at: lastNotification.created_at || new Date().toISOString(),
        read: false,
        ...lastNotification,
      });
    } catch (_) {
      /* ignore */
    }
  }, [lastNotification, addNotification]);

  useEffect(() => {
    if (!lastMessage || typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('kliq365:message:new', { detail: lastMessage }));
    fetchMessageThreads()
      .then((data) => {
        setDmThreads(Array.isArray(data?.threads) ? data.threads : Array.isArray(data) ? data : []);
      })
      .catch(() => {});
  }, [lastMessage]);

  // Guests hitting private deep links go to login with return intent (not Showcase).
  useEffect(() => {
    if (!isGuestSession) return;
    if (activeTab !== 'messages' && activeTab !== 'notifications') return;
    const next = `${location.pathname}${location.search || ''}`;
    navigate(authPathWithNext(next), { replace: true });
  }, [isGuestSession, activeTab, location.pathname, location.search, navigate]);
  const followingUsernames = useSyncStore((state) => state.followingUsernames) || [];
  const updateUser = useSyncStore((state) => state.updateUser);
  const logout = useSyncStore((state) => state.logout);
  const storeGroups = useSyncStore((state) => state.groups) || [];
  const addGroup = useSyncStore((state) => state.addGroup);
  const posts = useSyncStore((state) => state.posts);
  const remotePosts = useSyncStore((state) => state.remotePosts) || [];
  const addPost = useSyncStore((state) => state.addPost);
  const publishPost = useSyncStore((state) => state.publishPost);
  const loadMoreRemotePosts = useSyncStore((state) => state.loadMoreRemotePosts);
  const feedHasMore = useSyncStore((state) => state.feedHasMore);
  const feedLoadingMore = useSyncStore((state) => state.feedLoadingMore);
  const updatePost = useSyncStore((state) => state.updatePost);
  const notifications = useSyncStore((state) => state.notifications) || [];
  const settings = useSyncStore((state) => state.settings) || {};
  const updateSettings = useSyncStore((state) => state.updateSettings);
  const sessionStats = useSyncStore((state) => state.sessionStats) || { startedAt: Date.now(), mode: 'explore', minutesByMode: { explore: 0, deep: 0, create: 0 }, postsCreatedThisSession: 0 };
  const setSessionMode = useSyncStore((state) => state.setSessionMode);
  const incrementPostsCreatedThisSession = useSyncStore((state) => state.incrementPostsCreatedThisSession);
  const followUser = useSyncStore((state) => state.followUser);
  const unfollowUser = useSyncStore((state) => state.unfollowUser);
  const resolveProfileByUsername = useSyncStore((state) => state.resolveProfileByUsername);

  const getUserByUsername = (username) => {
    const q = String(username || '').trim().toLowerCase();
    if (!q) return null;
    // Prefer authenticated session identity over directory/seed copies of the same username.
    if (user?.id && user.id !== 'guest' && user?.username && (user.username || '').toLowerCase() === q) {
      return { ...user, displayName: user.name };
    }
    const fromReal = realUsers.find((u) => (u.username || '').toLowerCase() === q);
    if (fromReal) return fromReal;
    return null;
  };
  const viewUserUsernameDecoded = viewUserUsername
    ? decodeURIComponent(viewUserUsername)
    : null;
  const viewUser = viewUserUsernameDecoded ? getUserByUsername(viewUserUsernameDecoded) : null;
  const isOwnProfileRoute =
    !!user?.username &&
    !!viewUser?.username &&
    (user.username || '').toLowerCase() === (viewUser.username || '').toLowerCase();
  const isFollowingViewUser = viewUser
    ? followingUsernames.includes((viewUser.username || '').toLowerCase())
    : false;

  useEffect(() => {
    if (!viewUserUsernameDecoded) {
      setProfileRouteResolved(false);
      setProfileRouteLoading(false);
      return;
    }
    const un = String(viewUserUsernameDecoded).trim();
    const q = un.toLowerCase();
    const hasLocal =
      realUsers.some((u) => (u.username || '').toLowerCase() === q) ||
      (user?.username && (user.username || '').toLowerCase() === q);
    if (hasLocal) {
      setProfileRouteLoading(false);
      setProfileRouteResolved(true);
      return;
    }
    let cancelled = false;
    setProfileRouteLoading(true);
    setProfileRouteResolved(false);
    resolveProfileByUsername(un).then(() => {
      if (cancelled) return;
      setProfileRouteLoading(false);
      setProfileRouteResolved(true);
    });
    return () => {
      cancelled = true;
    };
  }, [viewUserUsernameDecoded, realUsers, user?.username, resolveProfileByUsername]);
  const likedPosts = new Set(likedPostIds);
  const notificationsUnread = notifications.filter((n) => !n.read).length;
  const sessionMode = settings.sessionMode || 'explore'; // explore | deep | create

  const theme = darkMode ? {
    bg: '#0a0a0f',
    bgSecondary: '#12121a',
    text: '#ffffff',
    textSecondary: '#9ca3af',
    textMuted: '#6b7280',
    border: 'rgba(255, 255, 255, 0.1)',
    font: 'Outfit, system-ui, -apple-system, sans-serif',
  } : {
    bg: '#f8fafc',
    bgSecondary: '#ffffff',
    text: '#111827',
    textSecondary: '#4b5563',
    textMuted: '#9ca3af',
    border: 'rgba(0, 0, 0, 0.1)',
    font: 'Outfit, system-ui, -apple-system, sans-serif',
  };

  const stories = getUsersAsStories(user?.avatar, 6);

  // Real posts only — sort newest first (Facebook-style)
  const sortByTime = (a, b) => {
    const normalizeTime = (post) => {
      if (post?.createdAt) {
        if (typeof post.createdAt === 'number') return post.createdAt;
        const parsed = Date.parse(post.createdAt);
        if (!Number.isNaN(parsed)) return parsed;
      }
      if (typeof post?.id === 'string' && post.id.startsWith('post-')) {
        const num = parseInt(post.id.replace('post-', ''), 10);
        if (!Number.isNaN(num)) return num;
      }
      return 0;
    };
    const ta = normalizeTime(a);
    const tb = normalizeTime(b);
    return tb - ta;
  };
  const feedBase = [...remotePosts, ...posts].sort(sortByTime);

  // Session modes:
  // - explore: full blended feed (default)
  // - deep: only people you follow
  // - create: light feed (first few posts) so creation stays front-and-center
  let feedPosts = feedBase;
  if (sessionMode === 'deep') {
    feedPosts = feedBase.filter(
      (p) =>
        p.user?.username &&
        followingUsernames.includes((p.user.username || '').toLowerCase()),
    );
  } else if (sessionMode === 'create') {
    feedPosts = feedBase.slice(0, 5);
  }

  // No mock reels — real uploads will populate this
  const reels = [];

  const [dmThreads, setDmThreads] = useState([]);
  const [dmThreadsLoading, setDmThreadsLoading] = useState(false);

  useEffect(() => {
    if (!user?.id || user.id === 'guest') {
      setDmThreads([]);
      return undefined;
    }
    let cancelled = false;
    setDmThreadsLoading(true);
    fetchMessageThreads()
      .then((data) => {
        if (!cancelled) setDmThreads(Array.isArray(data?.threads) ? data.threads : []);
      })
      .catch(() => {
        if (!cancelled) setDmThreads([]);
      })
      .finally(() => {
        if (!cancelled) setDmThreadsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, location.pathname]);

  const messages = dmThreads;

  // Search functionality - filter realUsers by query
  const searchResults = searchQuery.trim()
    ? realUsers.filter((u) => {
        const query = searchQuery.toLowerCase();
        return (
          u.username?.toLowerCase().includes(query) ||
          u.name?.toLowerCase().includes(query) ||
          u.email?.toLowerCase().includes(query) ||
          u.bio?.toLowerCase().includes(query)
        );
      }).slice(0, 10) // Limit to 10 results
    : [];

  const toggleLike = (postId) => {
    if (typeof toggleLikePost === 'function') toggleLikePost(postId);
  };

  const toggleSave = (postId) => {
    const newSaved = new Set(savedPosts);
    if (newSaved.has(postId)) {
      newSaved.delete(postId);
    } else {
      newSaved.add(postId);
    }
    setSavedPosts(newSaved);
  };

  // On real devices the OS already shows time, signal, and battery,
  // so the in-app status bar is disabled.
  const StatusBar = () => null;

  const HomeScreen = () => (
    <div className="h-full flex flex-col font-[family-name:var(--theme-font)]" style={{ background: theme.bg, fontFamily: theme.font }}>
      <div className="px-4 pt-2 pb-3 flex items-center justify-between sticky top-0 z-20 border-b border-white/5" style={{ background: `${theme.bg}dd`, backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
        <Link to="/" className="flex items-center gap-2 no-underline">
          <img 
            src="/kliq365_logo.png" 
            alt="Kliq365 Logo" 
            className="w-9 h-9 rounded-xl object-contain"
            style={{ boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)' }}
          />
          <h1 className="text-xl font-black m-0" style={{ color: theme.text }}>
            KLIQ<span style={{ background: 'linear-gradient(135deg, #06b6d4, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>365</span>
            <span className="sr-only"> — home feed</span>
          </h1>
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/notifications" className="relative block p-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)' }} aria-label="Notifications">
            <Bell className="w-5 h-5" style={{ color: theme.textSecondary }} aria-hidden />
            {notificationsUnread > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>{notificationsUnread > 99 ? '99+' : notificationsUnread}</span>
            )}
          </Link>
          <Link to="/messages" className="relative block p-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)' }} aria-label="Messages">
            <MessageCircle className="w-5 h-5" style={{ color: theme.textSecondary }} aria-hidden />
            {messages.reduce((n, m) => n + (m.unread || 0), 0) > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>{(() => { const n = messages.reduce((a, m) => a + (m.unread || 0), 0); return n > 99 ? '99+' : n; })()}</span>
            )}
          </Link>
          <button
            type="button"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={() => updateSettings({ theme: darkMode ? 'light' : 'dark' })}
            className="p-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.05)' }}
          >
            {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-500" />}
          </button>
        </div>
      </div>

      {/* Session mode switcher: Explore / Deep Focus / Create */}
      <div className="px-4 pt-2 pb-1 sticky top-[52px] z-10" style={{ background: `${theme.bg}e6`, backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
        <div className="inline-flex items-center justify-between w-full gap-1 rounded-2xl px-1.5 py-1.5 border border-white/10 bg-black/20">
          {[
            { id: 'explore', label: 'Explore', desc: 'Full feed' },
            { id: 'deep', label: 'Deep Focus', desc: 'Following only' },
            { id: 'create', label: 'Create Only', desc: 'Light feed' },
          ].map((mode) => {
            const isActive = sessionMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setSessionMode?.(mode.id)}
                className={`flex-1 px-2 py-1 rounded-xl text-[11px] font-semibold transition-all ${
                  isActive ? 'bg-white text-black shadow-sm' : 'text-[rgba(209,213,219,0.85)]'
                }`}
              >
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
        {/* Time well spent — session stats */}
        {(() => {
          const mb = sessionStats.minutesByMode || { explore: 0, deep: 0, create: 0 };
          const currentMin = (Date.now() - (sessionStats.startedAt || Date.now())) / 60000;
          const exploreMin = (mb.explore || 0) + (sessionMode === 'explore' ? currentMin : 0);
          const deepMin = (mb.deep || 0) + (sessionMode === 'deep' ? currentMin : 0);
          const createMin = (mb.create || 0) + (sessionMode === 'create' ? currentMin : 0);
          const total = exploreMin + deepMin + createMin;
          const postsCount = sessionStats.postsCreatedThisSession || 0;
          return (
            <p className="text-[10px] text-center pt-1" style={{ color: theme.textMuted }}>
              Time well spent — Explore {Math.round(exploreMin)}m · Deep {Math.round(deepMin)}m · Create {Math.round(createMin)}m
              {postsCount > 0 && ` · ${postsCount} post${postsCount !== 1 ? 's' : ''}`}
            </p>
          );
        })()}
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide pb-36">
        <div className="px-4 py-3">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide">
            {stories.map((story) => {
              // Only use profile link for "Add Story" (own, no story); stories with content open the viewer
              const profileUrl = !story.hasStory && story.isOwn ? '/profile' : null;
              return (
              <motion.button
                key={story.id}
                type="button"
                className="flex flex-col items-center gap-1.5 flex-shrink-0 border-0 bg-transparent p-0 text-left"
                aria-label={
                  story.isOwn && !story.hasStory
                    ? 'Add a story'
                    : story.isLive
                      ? `Watch ${story.username}'s live story`
                      : `View ${story.username}'s story`
                }
                onClick={() => {
                  if (story.isLive && story.username) {
                    navigate(`/live/room/${encodeURIComponent(story.username)}`);
                    return;
                  }
                  if (profileUrl) navigate(profileUrl);
                  else if (!story.isOwn || story.hasStory) {
                    setActiveStory(story);
                    setShowStoryViewer(true);
                  }
                }}
                whileTap={{ scale: 0.95 }}
              >
                <div className="p-[2.5px] rounded-full" style={{ background: story.isLive ? 'linear-gradient(135deg, #ef4444, #ec4899, #8b5cf6)' : story.hasStory ? 'linear-gradient(135deg, #f59e0b, #ec4899, #8b5cf6)' : 'rgba(255,255,255,0.2)' }}>
                  <div className="p-[2px] rounded-full" style={{ background: theme.bg }}>
                    <div className="relative">
                      <img src={blobDisplayUrl(story.avatar)} alt="" className="w-16 h-16 rounded-full object-cover" />
                      {story.isOwn && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full flex items-center justify-center border-2" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', borderColor: theme.bg }}>
                          <PlusSquare className="w-3.5 h-3.5 text-white" />
                        </div>
                      )}
                      {story.isLive && (
                        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md text-[9px] font-bold text-white uppercase" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>Live</div>
                      )}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-medium w-16 text-center truncate" style={{ color: story.isOwn ? theme.textMuted : theme.text }}>{story.isOwn ? 'Add Story' : story.username}</span>
              </motion.button>
            ); })}
          </div>
        </div>

        {!isGuestSession && (
          <div className="px-3 pb-2">
            <PeopleYouMayKnow
              people={realUsers}
              followingUsernames={followingUsernames}
              currentUsername={user?.username}
              onFollow={(un) => followUser?.(un)}
              theme={{
                bgCard: darkMode ? 'bg-white/5' : 'bg-white',
                border: darkMode ? 'border-white/10' : 'border-gray-200',
                text: darkMode ? 'text-white' : 'text-gray-900',
                textMuted: darkMode ? 'text-gray-500' : 'text-gray-500',
              }}
              darkMode={darkMode}
            />
          </div>
        )}

        <div className="pb-8">
          {feedPosts.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="w-20 h-20 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))' }}>
                <Home className="w-10 h-10" style={{ color: theme.textMuted }} />
              </div>
              <h3 className="text-lg font-bold mb-2" style={{ color: theme.text }}>Your feed is waiting</h3>
              <p className="text-sm mb-6 max-w-[280px] mx-auto" style={{ color: theme.textSecondary }}>
                Follow people, invite friends, or create a post — that&apos;s how home fills up.
              </p>
              <div className="flex flex-col items-center gap-3">
                <motion.button onClick={() => setShowCreatePost(true)} className="px-6 py-3 rounded-xl font-semibold text-white" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }} whileTap={{ scale: 0.98 }}>Create post</motion.button>
                <InviteFriendsButton username={user?.username} dark={darkMode} />
                <Link to="/discover" className="text-sm font-semibold" style={{ color: '#67e8f9' }}>Find people</Link>
              </div>
            </div>
          ) : (
            <VirtualizedFeed
              items={feedPosts}
              estimatedItemHeight={520}
              hasMore={feedHasMore}
              loadingMore={feedLoadingMore}
              onEndReached={() => {
                if (feedHasMore && !feedLoadingMore) loadMoreRemotePosts?.();
              }}
              renderItem={(post, index) => {
            const isLiked = likedPosts.has(post.id);
            const isSaved = savedPosts.has(post.id);
            return (
              <motion.div
                key={post.id}
                className="mb-4 px-3"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index, 6) * 0.05 }}
              >
                <div className="p-[1px] rounded-3xl bg-gradient-to-br from-indigo-500/40 via-purple-500/30 to-pink-500/40 shadow-[0_12px_35px_rgba(15,23,42,0.7)]">
                  <div className="rounded-[1.4rem]" style={{ background: theme.bgSecondary, border: `1px solid ${theme.border}` }}>
                <div className="px-4 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {post.user?.username ? (
                      <Link to={`/user/${post.user.username}`} className="flex items-center gap-3">
                        <div className="p-[2px] rounded-full" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899)' }}>
                          <img src={blobDisplayUrl(post.user.avatar)} alt="" className="w-9 h-9 rounded-full border-2" style={{ borderColor: theme.bg }} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm" style={{ color: theme.text }}>{post.user.username}</span>
                            {post.user.verified && (
                              <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)' }}>
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </div>
                          <span className="text-[11px]" style={{ color: theme.textMuted }}>{post.timestamp} ago</span>
                        </div>
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="p-[2px] rounded-full" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899)' }}>
                          <img src={blobDisplayUrl(post.user.avatar)} alt="" className="w-9 h-9 rounded-full border-2" style={{ borderColor: theme.bg }} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm" style={{ color: theme.text }}>{post.user.username}</span>
                            {post.user.verified && (
                              <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)' }}>
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </div>
                          <span className="text-[11px]" style={{ color: theme.textMuted }}>{post.timestamp} ago</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`More options for ${post.user?.username || 'post'}`}
                    className="rounded-lg p-1"
                  >
                    <MoreHorizontal className="w-5 h-5" style={{ color: theme.textSecondary }} aria-hidden />
                  </button>
                </div>
                <div className="aspect-square relative bg-black/40">
                  {getPostMediaUrl(post) ? (
                    <img src={getPostMediaUrl(post)} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.15))' }}>
                      <p className="text-sm text-center" style={{ color: theme.textSecondary }}>{post.content || 'No media'}</p>
                    </div>
                  )}
                  {post.views && (
                    <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2 py-1 rounded-lg backdrop-blur-md" style={{ background: 'rgba(0,0,0,0.5)' }}>
                      <Eye className="w-3 h-3 text-white" />
                      <span className="text-white text-xs">{post.views.toLocaleString()}</span>
                    </div>
                  )}
                </div>
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-4">
                      <motion.button
                        type="button"
                        aria-label={isLiked ? 'Unlike post' : 'Like post'}
                        aria-pressed={isLiked}
                        onClick={() => toggleLike(post.id)}
                        whileTap={{ scale: 0.8 }}
                      >
                        <Heart className={`w-7 h-7 ${isLiked ? 'scale-110' : ''}`} style={{ color: isLiked ? '#ef4444' : theme.text }} fill={isLiked ? '#ef4444' : 'none'} aria-hidden />
                      </motion.button>
                      <button type="button" aria-label="Comment on post">
                        <MessageCircle className="w-7 h-7" style={{ color: theme.text }} aria-hidden />
                      </button>
                      <button type="button" aria-label="Share post">
                        <Send className="w-6 h-6" style={{ color: theme.text }} aria-hidden />
                      </button>
                    </div>
                    <motion.button
                      type="button"
                      aria-label={isSaved ? 'Remove post from saved' : 'Save post'}
                      aria-pressed={isSaved}
                      onClick={() => toggleSave(post.id)}
                      whileTap={{ scale: 0.8 }}
                    >
                      <Bookmark className="w-7 h-7" style={{ color: isSaved ? '#6366f1' : theme.text }} fill={isSaved ? '#6366f1' : 'none'} aria-hidden />
                    </motion.button>
                  </div>
                  <p className="font-semibold text-sm mb-1" style={{ color: theme.text }}>{(isLiked ? post.likes + 1 : post.likes).toLocaleString()} likes</p>
                  <p className="text-sm" style={{ color: theme.text }}><span className="font-semibold">{post.user.username}</span> {post.content}</p>
                  <button className="text-sm mt-1" style={{ color: theme.textMuted }}>View all {(post.comments ?? 0).toLocaleString()} comments</button>
                </div>
                  </div>
                </div>
              </motion.div>
            );
          }}
            />
          )}
          {feedHasMore && (
            <div className="px-6 pb-6 flex justify-center">
              <button
                type="button"
                disabled={feedLoadingMore}
                onClick={() => loadMoreRemotePosts?.()}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
                style={{ background: theme.bgSecondary, color: theme.text, border: `1px solid ${theme.border}` }}
              >
                {feedLoadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const ReelsScreen = () => {
    const reel = reels[0];
    const [reelLiked, setReelLiked] = useState(false);
    const [reelSaved, setReelSaved] = useState(false);
    const [isMuted, setIsMuted] = useState(true);

    if (reels.length === 0) {
      return (
        <div className="h-full flex flex-col items-center justify-center px-6" style={{ background: theme.bg }}>
          <div className="w-24 h-24 rounded-3xl flex items-center justify-center mb-6" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))' }}>
            <Film className="w-12 h-12" style={{ color: theme.textMuted }} />
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: theme.text }}>No reels yet</h2>
          <p className="text-sm text-center mb-6 max-w-[260px]" style={{ color: theme.textSecondary }}>Short-form videos from people you follow will show up here. Start following creators to see their reels.</p>
          <motion.button
            onClick={() => navigate('/discover')}
            className="px-6 py-3 rounded-2xl font-semibold text-white"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            whileTap={{ scale: 0.98 }}
          >
            Discover creators
          </motion.button>
        </div>
      );
    }

    return (
      <div className="h-full relative bg-black">
        <img src={reel.video} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 z-10">
          <StatusBar light />
          <div className="px-4 py-2 flex items-center justify-between">
            <span className="text-white text-lg font-bold">Reels</span>
            <button type="button" className="p-2" aria-label="Create a reel">
              <Camera className="w-6 h-6 text-white" aria-hidden />
            </button>
          </div>
        </div>
        <div className="absolute right-3 bottom-32 flex flex-col items-center gap-5">
          <motion.button
            onClick={() => setReelLiked(!reelLiked)}
            className="flex flex-col items-center"
            whileTap={{ scale: 0.9 }}
          >
            <div className={`p-2 rounded-full ${reelLiked ? 'bg-red-500/20' : 'bg-white/10'} backdrop-blur-md`}>
              <Heart className={`w-7 h-7 ${reelLiked ? 'text-red-500 fill-red-500' : 'text-white'}`} />
            </div>
            <span className="text-white text-xs font-semibold mt-1">{reel.likes}</span>
          </motion.button>
          <button className="flex flex-col items-center">
            <div className="p-2 rounded-full bg-white/10 backdrop-blur-md"><MessageCircle className="w-7 h-7 text-white" /></div>
            <span className="text-white text-xs font-semibold mt-1">{reel.comments}</span>
          </button>
          <button className="flex flex-col items-center">
            <div className="p-2 rounded-full bg-white/10 backdrop-blur-md"><Send className="w-7 h-7 text-white" /></div>
            <span className="text-white text-xs font-semibold mt-1">Share</span>
          </button>
          <motion.button
            onClick={() => setReelSaved(!reelSaved)}
            className="flex flex-col items-center"
            whileTap={{ scale: 0.9 }}
          >
            <div className={`p-2 rounded-full ${reelSaved ? 'bg-indigo-500/20' : 'bg-white/10'} backdrop-blur-md`}>
              <Bookmark className={`w-7 h-7 ${reelSaved ? 'text-indigo-400 fill-indigo-400' : 'text-white'}`} />
            </div>
          </motion.button>
          <button type="button" className="flex flex-col items-center" aria-label="More reel options">
            <div className="p-2 rounded-full bg-white/10 backdrop-blur-md"><MoreHorizontal className="w-7 h-7 text-white" aria-hidden /></div>
          </button>
          <div className="w-9 h-9 rounded-lg border-2 border-white flex items-center justify-center mt-2" style={{ background: 'linear-gradient(135deg, #6366f1, #ec4899)' }}>
            <Music className="w-5 h-5 text-white" />
          </div>
        </div>
        <div className="absolute bottom-3 left-3 right-16 px-4">
          <button
            type="button"
            aria-label={isMuted ? 'Unmute reel' : 'Mute reel'}
            aria-pressed={isMuted}
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 bg-black/50 backdrop-blur-md rounded-full mb-2"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-white" aria-hidden /> : <Volume2 className="w-4 h-4 text-white" aria-hidden />}
          </button>
          <div className="flex items-center gap-3 mb-3">
            {reel.user?.username ? (
              <Link to={`/user/${reel.user.username}`} className="flex items-center gap-3">
                <div className="p-[2px] rounded-full" style={{ background: 'linear-gradient(135deg, #6366f1, #ec4899)' }}>
                  <img src={blobDisplayUrl(reel.user.avatar)} alt="" className="w-10 h-10 rounded-full border-2 border-black" />
                </div>
                <span className="text-white font-semibold">{reel.user.username}</span>
                {reel.user.verified && (
                  <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)' }}>
                    <Check className="w-2.5 h-2.5 text-white" />
                  </div>
                )}
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <div className="p-[2px] rounded-full" style={{ background: 'linear-gradient(135deg, #6366f1, #ec4899)' }}>
                  <img src={blobDisplayUrl(reel.user.avatar)} alt="" className="w-10 h-10 rounded-full border-2 border-black" />
                </div>
                <span className="text-white font-semibold">{reel.user.username}</span>
                {reel.user.verified && (
                  <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)' }}>
                    <Check className="w-2.5 h-2.5 text-white" />
                  </div>
                )}
              </div>
            )}
            <button
              className="ml-2 px-4 py-1.5 rounded-lg text-white text-sm font-semibold"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
              onClick={() => {
                if (!reel.user?.username) return;
                const username = reel.user.username;
                if (followingUsernames.includes((username || '').toLowerCase())) {
                  unfollowUser(username);
                } else {
                  followUser(username);
                  navigate(`/user/${encodeURIComponent(username)}`);
                }
              }}
            >
              {reel.user?.username &&
              followingUsernames.includes((reel.user.username || '').toLowerCase())
                ? 'Following'
                : 'Follow'}
            </button>
          </div>
          <p className="text-white text-sm mb-2">{reel.caption}</p>
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-white" />
            <span className="text-white/80 text-xs">{reel.music}</span>
          </div>
        </div>
      </div>
    );
  };

  const DiscoverScreen = () => {
    const contentTypeTabs = ['Featured', 'Artists', 'Live', 'Reels'];
    const genrePills = ['Music', 'Art', 'Gaming', 'Pop', 'R&B', 'Hip-Hop', 'Electronic'];
    const [contentTab, setContentTab] = useState('Featured');
    const [genre, setGenre] = useState('Music');
    const discoverUsers = realUsers.length > 0 ? realUsers : [];

    return (
      <div className="h-full flex flex-col" style={{ background: theme.bg }}>
        <div className="px-4 py-3">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <Link to="/kliq-pro" className="flex items-center gap-2 px-3 py-3 rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.25), rgba(249,115,22,0.25))' }}>
              <Crown className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="font-bold text-white text-xs truncate">Kliq Pro</span>
            </Link>
            <Link to="/dating" className="flex items-center gap-2 px-3 py-3 rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(244,63,94,0.25), rgba(251,146,60,0.25))' }}>
              <Heart className="w-5 h-5 text-rose-400 shrink-0" />
              <span className="font-bold text-white text-xs truncate">Dating</span>
            </Link>
            <Link to="/kliqtube" className="flex items-center gap-2 px-3 py-3 rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(239,68,68,0.25), rgba(249,115,22,0.25))' }}>
              <Video className="w-5 h-5 text-red-400 shrink-0" />
              <span className="font-bold text-white text-xs truncate">KliqTube</span>
            </Link>
            <Link to="/studio" className="flex items-center gap-2 px-3 py-3 rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.25), rgba(249,115,22,0.25))' }}>
              <Zap className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="font-bold text-white text-xs truncate">Studio</span>
            </Link>
            <Link to="/collections" className="flex items-center gap-2 px-3 py-3 rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.25), rgba(168,85,247,0.25))' }}>
              <Bookmark className="w-5 h-5 text-violet-400 shrink-0" />
              <span className="font-bold text-white text-xs truncate">Collections</span>
            </Link>
          </div>
          <div className="relative">
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <Search className="w-5 h-5" style={{ color: theme.textMuted }} />
              <input
                type="text"
                placeholder="Search users, friends, profiles..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchResults(e.target.value.trim().length > 0);
                }}
                onFocus={() => setShowSearchResults(searchQuery.trim().length > 0)}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
                className="flex-1 bg-transparent outline-none text-sm"
                style={{ color: theme.text }}
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setShowSearchResults(false);
                  }}
                  className="p-1 rounded-lg"
                >
                  <X className="w-4 h-4" style={{ color: theme.textMuted }} />
                </button>
              )}
            </div>
            {/* Search Results Dropdown */}
            {showSearchResults && searchResults.length > 0 && (
              <div className="absolute top-full mt-2 left-0 right-0 rounded-2xl border border-white/10 shadow-2xl z-50 max-h-80 overflow-y-auto" style={{ background: theme.bgSecondary }}>
                <div className="p-2">
                  <div className="px-3 py-2 text-xs font-semibold uppercase" style={{ color: theme.textMuted }}>
                    Users ({searchResults.length})
                  </div>
                  {searchResults.map((u) => (
                    <Link
                      key={u.id || u.username}
                      to={`/user/${u.username}`}
                      onClick={() => {
                        setSearchQuery('');
                        setShowSearchResults(false);
                      }}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors"
                    >
                      <img
                        src={blobDisplayUrl(u.avatar) || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name || u.username)}&background=6366f1&color=fff`}
                        alt={u.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm truncate" style={{ color: theme.text }}>{u.name || u.username}</div>
                        <div className="text-xs truncate" style={{ color: theme.textMuted }}>@{u.username}</div>
                        {u.bio && (
                          <div className="text-xs truncate mt-0.5" style={{ color: theme.textMuted }}>{u.bio}</div>
                        )}
                      </div>
                      {u.verified && (
                        <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {showSearchResults && searchQuery.trim() && searchResults.length === 0 && (
              <div className="absolute top-full mt-2 left-0 right-0 rounded-2xl border border-white/10 shadow-2xl z-50 p-4" style={{ background: theme.bgSecondary }}>
                <div className="text-center" style={{ color: theme.textMuted }}>
                  <p className="text-sm">No users found</p>
                  <p className="text-xs mt-1">Try searching by name, username, or email</p>
                </div>
              </div>
            )}
          </div>
        </div>
        {/* MySpace-style content type tabs */}
        <div className="px-4 pb-2">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {contentTypeTabs.map((tab) => (
              <motion.button
                key={tab}
                onClick={() => setContentTab(tab)}
                className="px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap"
                style={{ background: contentTab === tab ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.05)', color: contentTab === tab ? 'white' : theme.textSecondary }}
                whileTap={{ scale: 0.95 }}
              >
                {tab}
              </motion.button>
            ))}
          </div>
        </div>
        {/* Genre pills */}
        <div className="px-4 pb-3">
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide">
            {genrePills.map((g) => (
              <button key={g} onClick={() => setGenre(g)} className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap" style={{ background: genre === g ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.05)', color: genre === g ? '#818cf8' : theme.textMuted }}>{g}</button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-1 pb-36 scrollbar-hide">
          {/* Featured hero cards - MySpace style */}
          {contentTab === 'Featured' && discoverUsers.length === 0 && (
            <div className="px-4 py-12 text-center">
              <Users className="w-16 h-16 mx-auto mb-4 opacity-50" style={{ color: theme.textMuted }} />
              <p className="text-sm font-medium mb-1" style={{ color: theme.text }}>No featured users yet</p>
              <p className="text-xs" style={{ color: theme.textMuted }}>More people will appear here as they join</p>
            </div>
          )}
          {contentTab === 'Featured' && discoverUsers.length > 0 && (
            <div className="grid grid-cols-2 gap-1 mb-2">
              {discoverUsers.slice(0, 4).map((u, i) => (
                <Link
                  key={u.id}
                  to={`/user/${u.username}`}
                  className={`relative aspect-[4/3] overflow-hidden rounded-lg ${i < 2 ? '' : ''}`}
                  aria-label={`${u.displayName || u.name || u.username} (@${u.username}) — view profile`}
                >
                  <img src={blobDisplayUrl(u.avatar || u.coverPhotoUrl)} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-2">
                    <p className="font-bold text-white text-xs truncate">{u.displayName || u.name}</p>
                    <p className="text-white/80 text-[10px] truncate">@{u.username}</p>
                  </div>
                  {i === 0 && <span className="absolute top-1 left-1 px-2 py-0.5 rounded text-[9px] font-bold text-white" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>FEATURED</span>}
                </Link>
              ))}
            </div>
          )}
          <div className="grid grid-cols-3 gap-0.5">
            {(contentTab === 'Featured' ? discoverUsers.slice(4, 22) : discoverUsers.concat(discoverUsers).slice(0, 18)).map((u, i) => (
              <Link
                key={`${u.id}-${i}`}
                to={`/user/${u.username}`}
                aria-label={`${u.displayName || u.name || u.username} (@${u.username}) — view profile`}
              >
                <motion.div
                  className="aspect-square relative overflow-hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <img src={blobDisplayUrl(u.avatar || u.coverPhotoUrl) || `https://picsum.photos/400?random=${i}`} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-2">
                    <p className="font-semibold text-white text-[10px] truncate">{u.displayName || u.name}</p>
                    <p className="text-white/80 text-[9px] truncate">@{u.username}</p>
                  </div>
                  {i % 5 === 0 && (
                    <div className="absolute top-1 right-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/60">
                      <Film className="w-2.5 h-2.5 text-white" />
                    </div>
                  )}
                  {i % 7 === 0 && (
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold text-white" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>LIVE</span>
                  )}
                </motion.div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const ProfileScreen = () => {
    if (isGuestSession) {
      return (
        <div className="h-full overflow-y-auto scrollbar-hide pb-36 px-6 pt-16 text-center" style={{ background: theme.bg }}>
          <div className="mx-auto mb-4 w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <User className="w-10 h-10" style={{ color: theme.textMuted }} />
          </div>
          <h1 className="text-xl font-bold mb-2" style={{ color: theme.text }}>Your profile</h1>
          <p className="text-sm mb-6" style={{ color: theme.textMuted }}>
            Sign in to see your avatar and profile — not other members&apos; photos.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              to={authPathWithNext('/profile')}
              className="py-2.5 rounded-xl font-semibold text-sm text-white"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              Sign in
            </Link>
            <Link
              to={authPathWithNext('/profile', 'register')}
              className="py-2.5 rounded-xl font-semibold text-sm"
              style={{ background: 'rgba(255,255,255,0.1)', color: theme.text }}
            >
              Create account
            </Link>
          </div>
        </div>
      );
    }
    return (
    <div className="h-full overflow-y-auto scrollbar-hide pb-36" style={{ background: theme.bg }}>
      <div className="px-4 py-3 flex items-center justify-between">
        <span className="text-lg font-bold" style={{ color: theme.text }}>{user.username}</span>
        <div className="flex items-center gap-3">
          <button className="p-2"><PlusSquare className="w-6 h-6" style={{ color: theme.text }} /></button>
          <button className="p-2"><Menu className="w-6 h-6" style={{ color: theme.text }} /></button>
        </div>
      </div>
      <div className="px-4">
        {user.coverPhoto && (
          <div className="h-24 w-full rounded-xl overflow-hidden mb-4 -mx-4">
            <img src={blobDisplayUrl(user.coverPhoto)} alt="Cover" className="w-full h-full object-cover" />
          </div>
        )}
        <div className="flex items-center gap-6 mb-4">
          <div className="p-[3px] rounded-full" style={{ background: 'linear-gradient(135deg, #6366f1, #ec4899)' }}>
            <div className="p-[2px] rounded-full" style={{ background: theme.bg }}>
              <ProfilePhotoUpload avatar={user.avatar} size="md" showButton className="[&_button]:rounded-full [&_div]:rounded-full" />
            </div>
          </div>
          <div className="flex-1 flex justify-around">
            <div className="text-center"><p className="font-bold text-lg" style={{ color: theme.text }}>{user.posts}</p><p className="text-xs" style={{ color: theme.textMuted }}>Posts</p></div>
            <div className="text-center"><p className="font-bold text-lg" style={{ color: theme.text }}>{user.followers?.toLocaleString?.() ?? user.followers}</p><p className="text-xs" style={{ color: theme.textMuted }}>Followers</p></div>
            <div className="text-center"><p className="font-bold text-lg" style={{ color: theme.text }}>{user.following}</p><p className="text-xs" style={{ color: theme.textMuted }}>Following</p></div>
          </div>
        </div>
        <div className="mb-4">
          <p className="font-semibold" style={{ color: theme.text }}>{user.name}</p>
          {user.bio && <p className="text-sm mt-1" style={{ color: theme.text }}>{user.bio}</p>}
          {user.location && <p className="text-sm" style={{ color: theme.textMuted }}>📍 {user.location}</p>}
          {user.website && (
            <a href={user.website.startsWith('http') ? user.website : `https://${user.website}`} target="_blank" rel="noopener noreferrer" className="text-sm block mt-1" style={{ color: '#6366f1' }}>
              {user.website.replace(/^https?:\/\//, '')}
            </a>
          )}
          {!user.bio && !user.location && !user.website && (
            <p className="text-sm" style={{ color: theme.textMuted }}>Tap Edit Profile to add your bio</p>
          )}
        </div>
        <div className="flex gap-2 mb-3">
          <motion.button
            onClick={() => setShowEditProfile(true)}
            className="flex-1 py-2.5 rounded-xl font-semibold text-sm text-white"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            whileTap={{ scale: 0.95 }}
          >
            Edit Profile
          </motion.button>
          <motion.button
            className="flex-1 py-2.5 rounded-xl font-semibold text-sm"
            style={{ background: 'rgba(255,255,255,0.1)', color: theme.text }}
            whileTap={{ scale: 0.95 }}
          >
            Share Profile
          </motion.button>
        </div>
        <motion.button
          type="button"
          onClick={() =>
            navigate(`/live/room/${encodeURIComponent(user?.username || 'my-stream')}`)
          }
          className="w-full mb-4 py-2.5 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2"
          style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}
          whileTap={{ scale: 0.95 }}
        >
          <Radio className="w-4 h-4" />
          Go Live
        </motion.button>
        <motion.button
          onClick={() => {
            if (typeof logout === 'function') {
              logout({ redirectTo: '/showcase' });
            } else if (typeof window !== 'undefined') {
              try {
                clearAuthToken();
                localStorage.removeItem('kliq365-has-entered');
                localStorage.removeItem('kliq365-sync-storage');
              } catch (_) {}
              window.location.replace('/showcase');
            }
          }}
          className="w-full py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 mt-2"
          style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171' }}
          whileTap={{ scale: 0.95 }}
        >
          <LogOut className="w-4 h-4" />
          Log out
        </motion.button>
      </div>
      <div className="flex border-t" style={{ borderColor: theme.border }}>
        <button className="flex-1 py-3 flex justify-center border-b-2" style={{ borderColor: theme.text }}>
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke={theme.text} strokeWidth="2"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></svg>
        </button>
        <button className="flex-1 py-3 flex justify-center"><Film className="w-6 h-6" style={{ color: theme.textMuted }} /></button>
        <button className="flex-1 py-3 flex justify-center"><Bookmark className="w-6 h-6" style={{ color: theme.textMuted }} /></button>
      </div>
      <div className="grid grid-cols-3 gap-0.5 pb-8">
        {(feedPosts.filter((p) => (p.user?.username || p.user?.name) === (user?.username || user?.name))).length > 0
          ? feedPosts.filter((p) => (p.user?.username || p.user?.name) === (user?.username || user?.name)).map((post) => (
            <div key={post.id} className="aspect-square">
              {getPostMediaUrl(post) ? (
                <img src={getPostMediaUrl(post)} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-2" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <span className="text-[10px] truncate text-center" style={{ color: theme.textMuted }}>{String(post.content ?? '').slice(0, 30) || 'Post'}</span>
                </div>
              )}
            </div>
          ))
          : [...Array(6)].map((_, i) => (
            <div key={`placeholder-${i}`} className="aspect-square flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.03)' }}>
              <PlusSquare className="w-8 h-8 opacity-30" style={{ color: theme.textMuted }} />
            </div>
          ))}
      </div>
    </div>
  );
  };

  const NotificationsScreen = () => (
    <div className="h-full flex flex-col" style={{ background: theme.bg }}>
      <StatusBar />
      <div className="px-4 py-3 flex items-center gap-4 border-b" style={{ borderColor: theme.border }}>
        <Link to="/" className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:opacity-80" aria-label="Back to home">
          <ChevronLeft className="w-6 h-6" style={{ color: theme.text }} aria-hidden />
        </Link>
        <span className="text-lg font-bold" style={{ color: theme.text }}>Activity</span>
      </div>
      <div className="overflow-y-auto px-4 py-3 scrollbar-hide" style={{ height: 'calc(100% - 120px)' }}>
        <FriendRequestsInbox />
        <p className="text-sm font-semibold mb-3" style={{ color: theme.text }}>Today</p>
        {notifications.length === 0 ? (
          <p className="text-center py-8 text-sm" style={{ color: theme.textMuted }}>No notifications yet.</p>
        ) : notifications.map((notif) => {
          const notifRow = (
            <motion.div
              className="flex items-center gap-3 py-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <div className="relative">
                <img src={blobDisplayUrl(notif.avatar) || '/placeholder.png'} alt="" className="w-11 h-11 rounded-full" />
                {notif.type === 'live' && <div className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded text-[8px] font-bold text-white" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>LIVE</div>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm" style={{ color: theme.text }}><span className="font-semibold">{notif.user}</span> {notif.text} <span style={{ color: theme.textMuted }}>{notif.time}</span></p>
              </div>
              {notif.image && <img src={notif.image} alt="" className="w-11 h-11 rounded object-cover" />}
              {notif.type === 'follow' && <motion.button className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }} whileTap={{ scale: 0.95 }}>Follow</motion.button>}
            </motion.div>
          );
          return notif.username ? (
            <Link key={notif.id} to={`/user/${notif.username}`} className="block">
              {notifRow}
            </Link>
          ) : (
            <div key={notif.id} className="block">
              {notifRow}
            </div>
          );
        })}
      </div>
    </div>
  );

  const MessagesScreen = () => (
    <div className="h-full flex flex-col" style={{ background: theme.bg }}>
      <StatusBar />
      <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: theme.border }}>
        <div className="flex items-center gap-4">
          <Link to="/" className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:opacity-80" aria-label="Back to home">
            <ChevronLeft className="w-6 h-6" style={{ color: theme.text }} aria-hidden />
          </Link>
          <span className="text-lg font-bold" style={{ color: theme.text }}>Messages</span>
        </div>
        <button className="p-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)' }}><PlusSquare className="w-5 h-5" style={{ color: theme.text }} /></button>
      </div>
      <div className="px-4 py-3">
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)' }}>
          <Search className="w-5 h-5" style={{ color: theme.textMuted }} />
          <input type="text" placeholder="Search messages..." className="flex-1 bg-transparent outline-none text-sm" style={{ color: theme.text }} />
        </div>
      </div>
      <div className="overflow-y-auto scrollbar-hide" style={{ height: 'calc(100% - 180px)' }}>
        {dmThreadsLoading ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm" style={{ color: theme.textMuted }}>Loading conversations…</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm mb-2" style={{ color: theme.text }}>No messages yet</p>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Open a friend&apos;s profile and start a chat — messages sync across your devices.
            </p>
          </div>
        ) : messages.map((msg) => {
          const msgRow = (
            <motion.div
              className="px-4 py-3 flex items-center gap-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="relative">
                <img src={blobDisplayUrl(msg.avatar) || '/kliq365_logo.png'} alt="" className="w-14 h-14 rounded-full object-cover" />
                {msg.online && <div className="absolute bottom-0 right-0 w-4 h-4 rounded-full border-2" style={{ background: '#10b981', borderColor: theme.bg }} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm" style={{ color: theme.text }}>{msg.user}</span>
                  <span className="text-xs" style={{ color: theme.textMuted }}>{formatMessageTime(msg.time)}</span>
                </div>
                <p className="text-sm truncate" style={{ color: msg.unread ? theme.text : theme.textMuted }}>{msg.lastMessage}</p>
              </div>
              {msg.unread > 0 && (
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                >
                  {msg.unread}
                </div>
              )}
            </motion.div>
          );
          return msg.username ? (
            <Link key={msg.id} to={`/messages/${msg.username}`} className="block">
              {msgRow}
            </Link>
          ) : (
            <div key={msg.id} className="block">
              {msgRow}
            </div>
          );
        })}
      </div>
    </div>
  );

  const ChatThreadScreen = () => {
    const [draft, setDraft] = useState('');
    const [localMessages, setLocalMessages] = useState([]);
    const [peer, setPeer] = useState(null);
    const [loadingThread, setLoadingThread] = useState(true);
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState('');

    useEffect(() => {
      if (!chatUsername || !user?.id || user.id === 'guest') {
        setLocalMessages([]);
        setPeer(null);
        setLoadingThread(false);
        return undefined;
      }
      let cancelled = false;
      setLoadingThread(true);
      setSendError('');
      fetchThreadWith(chatUsername)
        .then((data) => {
          if (cancelled) return;
          setPeer(data?.peer || null);
          setLocalMessages(
            (Array.isArray(data?.messages) ? data.messages : []).map((m) => ({
              id: m.id,
              fromSelf: !!m.fromSelf,
              text: m.text,
              ts: formatMessageTime(m.created_at),
              created_at: m.created_at,
            })),
          );
        })
        .catch(() => {
          if (!cancelled) {
            setLocalMessages([]);
            setPeer({ username: chatUsername, name: `@${chatUsername}`, avatar: '' });
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingThread(false);
        });
      return () => {
        cancelled = true;
      };
    }, [chatUsername, user?.id]);

    if (!chatUsername) {
      return (
        <div className="h-full flex items-center justify-center px-4" style={{ background: theme.bg }}>
          <p className="text-sm text-center" style={{ color: theme.textMuted }}>No conversation selected.</p>
        </div>
      );
    }

    const thread = messages.find((m) => m.username === chatUsername) || null;
    const displayName = peer?.name || thread?.user || `@${chatUsername}`;
    const avatar = peer?.avatar || thread?.avatar || '/kliq365_logo.png';

    const handleSend = async () => {
      if (!draft.trim() || sending) return;
      const text = draft.trim();
      setSending(true);
      setSendError('');
      try {
        const { message } = await sendDirectMessage(chatUsername, text);
        setLocalMessages((prev) => [
          ...prev,
          {
            id: message.id,
            fromSelf: true,
            text: message.text,
            ts: formatMessageTime(message.created_at),
            created_at: message.created_at,
          },
        ]);
        setDraft('');
        setDmThreads((prev) => {
          const rest = prev.filter((t) => t.username !== chatUsername);
          return [
            {
              id: `thread-${chatUsername}`,
              username: chatUsername,
              user: displayName,
              avatar,
              lastMessage: text,
              time: message.created_at,
              unread: 0,
              online: false,
            },
            ...rest,
          ];
        });
      } catch (err) {
        setSendError(err?.message || 'Could not send message.');
      } finally {
        setSending(false);
      }
    };

    return (
      <div className="h-full flex flex-col" style={{ background: theme.bg }}>
        <StatusBar />
        <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: theme.border }}>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/messages')} className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:opacity-80 cursor-pointer">
              <ChevronLeft className="w-6 h-6" style={{ color: theme.text }} />
            </button>
            <Link to={`/user/${chatUsername}`} className="flex items-center gap-2 no-underline">
              <div className="w-9 h-9 rounded-full overflow-hidden">
                <img src={blobDisplayUrl(avatar) || '/kliq365_logo.png'} alt={displayName} className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: theme.text }}>{displayName}</p>
                <p className="text-[11px]" style={{ color: theme.textMuted }}>@{chatUsername}</p>
              </div>
            </Link>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3 scrollbar-hide" style={{ background: theme.bgSecondary }}>
          {loadingThread ? (
            <div className="h-full flex items-center justify-center">
              <p className="text-sm text-center" style={{ color: theme.textMuted }}>Loading…</p>
            </div>
          ) : localMessages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <p className="text-sm text-center" style={{ color: theme.textMuted }}>
                Start a private conversation with {displayName}.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {localMessages.map((m) => (
                <div key={m.id} className={`flex ${m.fromSelf ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className="max-w-[75%] rounded-2xl px-3 py-2 text-sm"
                    style={
                      m.fromSelf
                        ? { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff' }
                        : { background: 'rgba(255,255,255,0.08)', color: theme.text }
                    }
                  >
                    <p>{m.text}</p>
                    <p className={`text-[10px] mt-0.5 text-right ${m.fromSelf ? 'text-white/70' : ''}`} style={!m.fromSelf ? { color: theme.textMuted } : undefined}>
                      {m.ts}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="px-3 py-2 border-t" style={{ borderColor: theme.border, background: theme.bgSecondary }}>
          {sendError && (
            <p className="text-xs text-red-400 px-2 pb-1">{sendError}</p>
          )}
          <div className="flex items-center gap-2">
            <button type="button" className="p-2 rounded-full" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <PlusSquare className="w-5 h-5" style={{ color: theme.textMuted }} />
            </button>
            <input
              type="text"
              placeholder="Message..."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend();
              }}
              className="flex-1 py-2 px-3 rounded-full text-sm outline-none"
              style={{ background: 'rgba(255,255,255,0.06)', color: theme.text, border: `1px solid ${theme.border}` }}
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!draft.trim() || sending}
              className="p-2 rounded-full disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              <Send className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const allGroupsForMobile = [...storeGroups.map((g) => ({ ...g, slug: g.slug || g.name?.toLowerCase().replace(/\s+/g, '-') })), ...seedGroups];
  const filteredGroups = groupsFilter === 'all' ? allGroupsForMobile
    : groupsFilter === 'live' ? allGroupsForMobile.filter((g) => g.is_live)
    : allGroupsForMobile.filter((g) => g.type === groupsFilter.toLowerCase());
  const liveGroupsMobile = allGroupsForMobile.filter((g) => g.is_live);
  const typeLabel = (t) => ({ stream: 'Stream', video_chat: 'Video', voice: 'Voice' }[t] || t);

  const CreateGroupModalMobile = () => {
    const [name, setName] = useState('');
    const [type, setType] = useState('video_chat');
    if (!showCreateGroup) return null;
    const handleCreate = () => {
      if (!name.trim()) return;
      const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const group = {
        id: `grp_${Date.now()}`,
        name: name.trim(),
        slug,
        description: null,
        type,
        category: 'Social',
        cover: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800',
        admin: user?.username,
        member_count: 1,
        viewers: 0,
        is_live: true,
      };
      addGroup(group);
      setShowCreateGroup(false);
      navigate(`/groups/room/${slug}`);
    };
    return (
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: 'rgba(0,0,0,0.7)' }} onClick={() => setShowCreateGroup(false)}>
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-6 pb-10 sm:p-6 mx-auto"
          style={{ background: theme.bgSecondary, borderTop: `1px solid ${theme.border}` }}
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="text-xl font-bold mb-4" style={{ color: theme.text }}>Create Group</h2>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Group name"
            className="w-full py-3 px-4 rounded-xl mb-4 outline-none"
            style={{ background: 'rgba(255,255,255,0.08)', color: theme.text, border: `1px solid ${theme.border}` }}
          />
          <div className="flex gap-2 mb-6">
            {['stream', 'video_chat', 'voice'].map((t) => (
              <button key={t} onClick={() => setType(t)} className={`flex-1 py-2.5 rounded-xl text-xs font-semibold ${type === t ? 'text-white' : ''}`} style={{ background: type === t ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.08)' }}>
                {t === 'stream' && <Video className="w-4 h-4 mx-auto mb-0.5" />}
                {t === 'video_chat' && <Users className="w-4 h-4 mx-auto mb-0.5" />}
                {t === 'voice' && <Mic className="w-4 h-4 mx-auto mb-0.5" />}
                {typeLabel(t)}
              </button>
            ))}
          </div>
          <motion.button onClick={handleCreate} disabled={!name.trim()} className="w-full py-3.5 rounded-xl font-bold text-white disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }} whileTap={{ scale: 0.98 }}>
            Create & Join
          </motion.button>
        </motion.div>
      </div>
    );
  };

  const GroupsScreen = () => (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: theme.bg }}>
      <StatusBar />
      <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: theme.border }}>
        <Link to="/" className="p-1 min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Back to home">
          <ChevronLeft className="w-6 h-6" style={{ color: theme.text }} aria-hidden />
        </Link>
        <span className="text-lg font-bold" style={{ color: theme.text }}>Groups</span>
        <motion.button onClick={() => setShowCreateGroup(true)} className="p-2 rounded-xl" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }} whileTap={{ scale: 0.9 }}>
          <PlusSquare className="w-5 h-5 text-white" />
        </motion.button>
      </div>
      <div className="px-4 py-3 flex items-center gap-2 overflow-x-auto scrollbar-hide">
        {[{ id: 'all', label: 'All' }, { id: 'live', label: 'Live' }, { id: 'stream', label: 'Stream' }, { id: 'video_chat', label: 'Video' }, { id: 'voice', label: 'Voice' }].map((f) => (
          <motion.button key={f.id} onClick={() => setGroupsFilter(f.id)} className="px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap" style={{ background: groupsFilter === f.id ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.08)', color: groupsFilter === f.id ? 'white' : theme.text }} whileTap={{ scale: 0.95 }}>{f.label}</motion.button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-36 scrollbar-hide">
        {liveGroupsMobile.length > 0 && (
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2" style={{ color: theme.textMuted }}>
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Live Now
            </p>
            <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 -mx-1">
              {liveGroupsMobile.slice(0, 5).map((g) => {
                if (!g.slug) return null;
                return (
                  <Link key={g.id} to={`/groups/room/${g.slug}`} className="flex-shrink-0 w-44">
                    <motion.div className="rounded-2xl overflow-hidden border-2" style={{ borderColor: 'rgba(99, 102, 241, 0.3)' }} whileTap={{ scale: 0.98 }}>
                      <div className="aspect-[4/3] relative">
                        <img src={g.cover || g.cover_photo} alt="" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                        <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-red-500 text-[10px] font-bold text-white flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />LIVE
                        </div>
                        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-medium text-white" style={{ background: g.type === 'voice' ? 'rgba(245,158,11,0.9)' : 'rgba(99,102,241,0.9)' }}>{typeLabel(g.type)}</span>
                        <div className="absolute bottom-2 left-2 right-2">
                          <p className="font-bold text-white text-sm drop-shadow-lg">{g.name}</p>
                          <p className="text-[10px] text-white/80">{(g.viewers || 0).toLocaleString()} watching</p>
                        </div>
                      </div>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
        <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: theme.textMuted }}>All Rooms</p>
        <div className="grid grid-cols-2 gap-3">
          {filteredGroups.map((g) => (
            <Link key={g.id} to={`/groups/room/${g.slug}`} className="block">
              <motion.div className="rounded-2xl overflow-hidden border" style={{ borderColor: theme.border }} whileTap={{ scale: 0.98 }}>
                <div className="aspect-[4/3] relative">
                  <img src={g.cover || g.cover_photo || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=400'} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  {g.is_live && <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-red-500 text-[9px] font-bold text-white flex items-center gap-1"><span className="w-1 h-1 bg-white rounded-full animate-pulse" />LIVE</span>}
                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-medium text-white" style={{ background: g.type === 'voice' ? 'rgba(245,158,11,0.9)' : g.type === 'stream' ? 'rgba(139,92,246,0.9)' : 'rgba(99,102,241,0.9)' }}>{typeLabel(g.type)}</span>
                  <div className="absolute bottom-2 left-2 right-2">
                    <p className="font-bold text-white text-sm drop-shadow-lg">{g.name}</p>
                    <p className="text-[10px] text-white/80">{(g.viewers || 0) > 0 ? (g.viewers || 0).toLocaleString() + ' watching · ' : ''}{(g.member_count || 0).toLocaleString()} members</p>
                  </div>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
        {filteredGroups.length === 0 && (
          <div className="py-16 text-center">
            <Users className="w-16 h-16 mx-auto mb-4 opacity-40" style={{ color: theme.textMuted }} />
            <p className="text-sm mb-2" style={{ color: theme.textMuted }}>No groups</p>
            <motion.button onClick={() => setShowCreateGroup(true)} className="px-6 py-2.5 rounded-xl font-semibold text-white" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }} whileTap={{ scale: 0.95 }}>Create Group</motion.button>
          </div>
        )}
      </div>
      <CreateGroupModalMobile />
    </div>
  );

  const UserProfileScreen = () => {
    if (!viewUser) {
      if (!profileRouteResolved || profileRouteLoading) {
        return (
          <div className="h-full flex flex-col items-center justify-center px-4" style={{ background: theme.bg }}>
            <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-center mt-4" style={{ color: theme.textMuted }}>Loading profile…</p>
          </div>
        );
      }
      return (
        <div className="h-full flex flex-col items-center justify-center px-4" style={{ background: theme.bg }}>
          <p className="text-center" style={{ color: theme.textMuted }}>User not found</p>
          <Link to="/" className="mt-4 text-indigo-400 font-semibold">Back to Home</Link>
        </div>
      );
    }
    return (
      <div className="h-full flex flex-col overflow-y-auto scrollbar-hide" style={{ background: theme.bg }}>
        <div className="px-4 py-3 flex items-center gap-4 border-b" style={{ borderColor: theme.border }}>
          <motion.button onClick={() => navigate(-1)} className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer" whileTap={{ scale: 0.9 }} aria-label="Back">
            <ChevronLeft className="w-6 h-6" style={{ color: theme.text }} />
          </motion.button>
          <span className="text-lg font-bold truncate" style={{ color: theme.text }}>@{viewUser.username}</span>
        </div>
        <div className="px-4 py-6 flex flex-col items-center">
          <div className="p-[3px] rounded-full mb-3" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899)' }}>
            <img src={blobDisplayUrl(viewUser.avatar)} alt="" className="w-24 h-24 rounded-full object-cover border-2" style={{ borderColor: theme.bg }} />
          </div>
          <h1 className="text-xl font-bold" style={{ color: theme.text }}>{viewUser.displayName || viewUser.name}</h1>
          <p className="text-sm mb-2" style={{ color: theme.textMuted }}>@{viewUser.username}</p>
          {viewUser.bio ? (
            <p className="text-sm text-center mb-4 max-w-sm" style={{ color: theme.textSecondary }}>{viewUser.bio}</p>
          ) : null}
          <div className="flex gap-6 mb-4">
            <span className="text-sm" style={{ color: theme.text }}><strong>{(viewUser.followers ?? 0).toLocaleString()}</strong> followers</span>
            <span className="text-sm" style={{ color: theme.text }}><strong>{(viewUser.following ?? 0).toLocaleString()}</strong> following</span>
            <span className="text-sm" style={{ color: theme.text }}><strong>{(viewUser.posts ?? 0).toLocaleString()}</strong> posts</span>
          </div>
          {viewUser.username && !isOwnProfileRoute && (
            <motion.button
              className={`px-8 py-2.5 rounded-xl font-semibold ${
                isFollowingViewUser
                  ? 'bg-gray-700 text-gray-100'
                  : 'text-white'
              }`}
              style={{
                background: isFollowingViewUser
                  ? undefined
                  : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                const username = viewUser.username;
                if (isFollowingViewUser) {
                  unfollowUser(username);
                } else {
                  followUser(username);
                }
              }}
            >
              {isFollowingViewUser ? 'Following' : 'Follow'}
            </motion.button>
          )}
          {viewUser.username && !isOwnProfileRoute && (
            <div className="mt-3">
              <FriendButton username={viewUser.username} />
            </div>
          )}
          {viewUser.username && !isOwnProfileRoute && (
            <motion.button
              type="button"
              className="mt-3 px-8 py-2.5 rounded-xl font-semibold text-white flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}
              whileTap={{ scale: 0.95 }}
              onClick={() =>
                navigate(`/call/start?u=${encodeURIComponent(viewUser.username)}`)
              }
              aria-label="Start video call"
            >
              <Phone className="w-4 h-4" />
              Call
            </motion.button>
          )}
          {viewUser.username && isOwnProfileRoute && (
            <Link
              to="/profile"
              className="px-8 py-2.5 rounded-xl font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              Edit profile
            </Link>
          )}
        </div>
      </div>
    );
  };

  const showBottomChrome = !['reels', 'messages', 'notifications', 'user'].includes(activeTab);
  const bottomNavOffset = `${MOBILE_LEGAL_FOOTER_HEIGHT_PX}px`;

  const renderScreen = () => {
    if (activeTab === 'user' && viewUserUsername) return <UserProfileScreen />;
    switch (activeTab) {
      case 'home': return <HomeScreen />;
      case 'discover': return <DiscoverScreen />;
      case 'reels': return <ReelsScreen />;
      case 'profile': return <ProfileScreen />;
      case 'messages': return chatUsername ? <ChatThreadScreen /> : <MessagesScreen />;
      case 'notifications': return <NotificationsScreen />;
      case 'groups': return <GroupsScreen />;
      default:
        if (SHELL_PRODUCT_TABS.has(activeTab)) return <ShellProductPanel tab={activeTab} />;
        return <HomeScreen />;
    }
  };

  return (
    <div
      className="w-full h-full min-h-[100dvh] overflow-hidden relative md:max-w-[430px] md:mx-auto md:min-h-[844px] md:h-[844px] md:rounded-[2.5rem] md:my-6 md:border-[8px] md:border-[#1a1a1a]"
      style={{
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <SEOEnhanced
        title="KLIQ365 · Feed, live & video"
        description="KLIQ365: feed, live & video in one app. Join free."
        keywords="KLIQ365, social media, feed, live streaming, reels, messaging, discover"
      />
      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-[126px] h-[37px] bg-black rounded-[20px] z-50 hidden md:block" aria-hidden />
      {activeTab !== 'reels' && <StatusBar />}
      <div className="h-full min-h-[calc(100dvh-120px)] md:min-h-0">{renderScreen()}</div>
      <EditProfileModal
        open={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        user={user}
        updateUser={updateUser}
        darkMode={darkMode}
      />
      {/* Create Post Modal */}
      <AnimatePresence>
        {showCreatePost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
            style={{ background: 'rgba(0,0,0,0.75)' }}
            onClick={() => { setShowCreatePost(false); setCreatePostContent(''); }}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden"
              style={{ background: theme.bgSecondary, borderTop: `1px solid ${theme.border}`, maxHeight: '90vh' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: theme.border }}>
                <span className="text-lg font-bold" style={{ color: theme.text }}>New post</span>
                <motion.button type="button" aria-label="Close new post" onClick={() => { setShowCreatePost(false); setCreatePostContent(''); }} className="p-2 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} whileTap={{ scale: 0.9 }}>
                  <X className="w-5 h-5" style={{ color: theme.text }} aria-hidden />
                </motion.button>
              </div>
              <div className="p-4">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ background: theme.border }}>
                    {blobDisplayUrl(user?.avatar) ? (
                      <img src={blobDisplayUrl(user?.avatar)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5" style={{ color: theme.textMuted }} />
                    )}
                  </div>
                  <textarea
                    value={createPostContent}
                    onChange={(e) => setCreatePostContent(e.target.value)}
                    placeholder="What's on your mind?"
                    className="flex-1 min-h-[100px] py-2 px-0 bg-transparent resize-none outline-none text-base placeholder-opacity-60"
                    style={{ color: theme.text }}
                  />
                </div>
                <motion.button
                  onClick={() => {
                    if (!createPostContent.trim()) return;
                    const now = Date.now();
                    const payload = {
                      id: `post-${now}`,
                      createdAt: now,
                      user: { name: user?.name ?? '', username: user?.username ?? 'user', avatar: user?.avatar, verified: user?.verified },
                      content: createPostContent.trim(),
                      media: [],
                      likes: 0,
                      comments: 0,
                      shares: 0,
                      views: 0,
                      timestamp: 'Just now',
                    };
                    if (typeof publishPost === 'function') publishPost(payload);
                    else if (typeof addPost === 'function') addPost(payload);
                    incrementPostsCreatedThisSession?.();
                    setCreatePostContent('');
                    setShowCreatePost(false);
                  }}
                  disabled={!createPostContent.trim()}
                  className="w-full py-3.5 rounded-xl font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                  whileTap={{ scale: 0.98 }}
                >
                  Post
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {showBottomChrome && <MobileLegalFooter theme={theme} visible />}
      {showBottomChrome && (
        <div
          className="absolute left-0 right-0 px-4 pt-4 pb-2 md:pb-4 z-40"
          style={{ bottom: bottomNavOffset }}
        >
          <div className="absolute inset-x-0 bottom-0 h-24 pointer-events-none" style={{ background: `linear-gradient(to top, ${theme.bg} 60%, transparent)` }} />
          <div className="relative flex items-center justify-around max-w-[320px] mx-auto py-2.5 px-4 rounded-3xl border border-white/10 shadow-2xl" style={{ background: `${theme.bgSecondary}ee`, backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
            {[
              { id: 'home', path: '/', icon: Home, label: 'Home' },
              { id: 'discover', path: '/discover', icon: Search, label: 'Discover' },
              { id: 'create', icon: PlusSquare, special: true, label: 'Create post' },
              { id: 'reels', path: '/reels', icon: Film, label: 'Reels' },
              { id: 'profile', path: '/profile', icon: User, label: 'Profile' },
            ].map((item) =>
              item.special ? (
                <motion.button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  onClick={() => requireAccount(() => setShowCreatePost(true))}
                  className="p-3.5 rounded-2xl shadow-lg"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 4px 14px rgba(99, 102, 241, 0.45)' }}
                  whileTap={{ scale: 0.9 }}
                  whileHover={{ scale: 1.05 }}
                >
                  <item.icon className="w-6 h-6 text-white" aria-hidden />
                </motion.button>
              ) : (
                <Link
                  key={item.id}
                  to={item.path}
                  aria-label={item.label}
                  className={`p-3 rounded-2xl transition-all duration-200 ${activeTab === item.id ? 'bg-white/15' : 'bg-transparent'}`}
                >
                  <item.icon className="w-6 h-6 transition-colors" style={{ color: activeTab === item.id ? theme.text : theme.textMuted }} aria-hidden />
                </Link>
              )
            )}
          </div>
        </div>
      )}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/30 rounded-full z-50 hidden md:block" aria-hidden />

      {/* Ad-Free badge */}
      <motion.div
        className="absolute right-4 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-full"
        style={{
          bottom: `calc(${MOBILE_LEGAL_FOOTER_HEIGHT_PX}px + 5.75rem)`,
          background: 'linear-gradient(135deg, rgba(16,185,129,0.3), rgba(20,184,166,0.3))',
          border: '1px solid rgba(16,185,129,0.4)',
        }}
      >
        <Shield className="w-3.5 h-3.5 text-emerald-400" />
        <span className="text-[10px] font-bold text-emerald-300">Ad-Free</span>
      </motion.div>

      {/* Story Viewer Modal */}
      <AnimatePresence mode="wait">
        {showStoryViewer && activeStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex flex-col"
            style={{ background: theme.bg }}
          >
            <div className="absolute top-4 left-0 right-0 z-10 flex items-center justify-between px-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-white/30">
                  <img src={blobDisplayUrl(activeStory.avatar)} alt="" className="w-full h-full object-cover" />
                </div>
                <span className="font-semibold text-white text-sm">@{activeStory.username}</span>
                {activeStory.isLive && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500 text-white uppercase">Live</span>
                )}
              </div>
              <motion.button
                type="button"
                aria-label="Close story viewer"
                onClick={() => { setShowStoryViewer(false); setActiveStory(null); }}
                className="p-2 rounded-full"
                style={{ background: 'rgba(255,255,255,0.2)' }}
                whileTap={{ scale: 0.9 }}
              >
                <X className="w-6 h-6 text-white" aria-hidden />
              </motion.button>
            </div>
            <div
              className="flex-1 flex items-center justify-center p-4"
              onClick={() => { setShowStoryViewer(false); setActiveStory(null); }}
            >
              <div className="w-full max-w-sm aspect-[9/16] rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(135deg, #1a1a25, #0a0a0f)' }}>
                <img src={activeStory.avatar} alt={`${activeStory.username}'s story`} className="w-full h-full object-cover" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MobileApp;