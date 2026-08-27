import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Home, Search, PlusSquare,
  Film, User, Bell, Settings, Zap, TrendingUp, Play, Users, ShoppingBag, Gamepad2,
  Radio, Video, ChevronRight, ChevronLeft, Sparkles, Crown, Gift, Music, Camera, Mic, X, Check, Phone,
  Briefcase, Calendar, Pin, PinOff, Database, Bot,
  Star, Globe, Moon, Sun, Menu, Flame, Diamond, Shield, Share2, Eye, ThumbsUp, FolderPlus,
  MessageSquare, ArrowUp, ArrowDown, Volume2, VolumeX, Maximize2, Minimize2,
  UserPlus, LayoutDashboard, Rss, Clock, Megaphone, BarChart3, Cake, Baby, Building2, CreditCard, FileText,
  ExternalLink, LogOut
} from 'lucide-react';
import { useSyncStore } from '../store/syncStore';
import { clearAuthToken } from '@/lib/authToken';
import { authPathWithNext } from '@/lib/safeReturnUrl';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { getUsersAsStories, seedGames, seedGroups, seedJobListings } from '@/data';
import {
  fetchMessageThreads,
  fetchThreadWith,
  sendDirectMessage,
  formatMessageTime,
} from '@/api/messagesApi';
import InviteFriendsButton from '@/components/InviteFriendsButton';
import PeopleYouMayKnow from '@/components/PeopleYouMayKnow';
import { useRealtime } from '@/hooks/useRealtime';
import { ProfilePhotoUpload } from './ProfilePhotoUpload';
import { EditProfileModal } from './EditProfileModal';
import { blobDisplayUrl } from '@/utils/blobDisplayUrl';
import { DesktopLeftSidebar } from './DesktopLeftSidebar';
import { ACHIEVEMENT_CONFIG } from '@/types/profileShowcase';
import SEOEnhanced from '@/components/SEOEnhanced';
import VirtualizedFeed from '@/components/feed/VirtualizedFeed';

const pathToPage = (path) => {
  const p = (path || '').replace(/^\//, '');
  const parts = p.split('/');
  if (parts[0] === 'page' && parts[1]) return parts[1].toLowerCase();
  const segment = parts[0];
  return segment || 'home';
};

/** Avatar for suggestion lists when `avatar` / blob URL is missing (matches Discover search fallback). */
function suggestionAvatarSrc(u) {
  const raw = u?.avatar || u?.coverPhoto || '';
  const resolved = blobDisplayUrl(raw);
  if (resolved) return resolved;
  const label = encodeURIComponent(u?.name || u?.username || 'User');
  return `https://ui-avatars.com/api/?name=${label}&background=6366f1&color=fff`;
}

/** Session (me) avatar — never invent a stock face; empty → icon placeholder. */
function SessionAvatar({ user, className = 'w-10 h-10 rounded-full', alt = 'Profile' }) {
  const src = blobDisplayUrl(user?.avatar);
  if (!src) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-white/10 text-gray-400`}
        aria-label={alt}
      >
        <User className="w-[45%] h-[45%]" />
      </div>
    );
  }
  return <img src={src} alt={alt} className={`${className} object-cover`} />;
}

const DesktopApp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = pathToPage(location.pathname);
  const chatUsername = location.pathname.startsWith('/messages/')
    ? location.pathname.replace(/^\/messages\//, '').split('/')[0]
    : '';
  const settingsTheme = useSyncStore((state) => state.settings?.theme ?? 'dark');
  const updateSettings = useSyncStore((state) => state.updateSettings);
  const darkMode = settingsTheme === 'dark';
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [activeStory, setActiveStory] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [savedPosts, setSavedPosts] = useState(new Set());
  const [messageUnread, setMessageUnread] = useState(0);
  const [dmThreads, setDmThreads] = useState([]);
  const [dmThreadsLoading, setDmThreadsLoading] = useState(false);
  const [dmDraft, setDmDraft] = useState('');
  const [dmMessages, setDmMessages] = useState([]);
  const [dmPeer, setDmPeer] = useState(null);
  const [dmLoadingThread, setDmLoadingThread] = useState(false);
  const [dmSending, setDmSending] = useState(false);
  const [dmSendError, setDmSendError] = useState('');
  const [showLiveModal, setShowLiveModal] = useState(false);
  const [fullscreenPost, setFullscreenPost] = useState(null);
  const [createPostContent, setCreatePostContent] = useState('');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupsFilter, setGroupsFilter] = useState('all'); // all, live, stream, video_chat, voice
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [showFullScreenProfile, setShowFullScreenProfile] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [discoverTab, setDiscoverTab] = useState('Featured');
  const [discoverGenre, setDiscoverGenre] = useState('Music');
  const [feedMode, setFeedMode] = useState('recent'); // recent | following
  const [collectionsSave, setCollectionsSave] = useState({}); // { postId: 'videos'|'music'|'art'|'photography' }
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showSessionStats, setShowSessionStats] = useState(false);
  const [profileRouteLoading, setProfileRouteLoading] = useState(false);
  const [profileRouteResolved, setProfileRouteResolved] = useState(false);

  const user = useSyncStore((state) => state.user);
  const isGuestSession = !user?.id || user.id === 'guest';
  const followingUsernames = useSyncStore((state) => state.followingUsernames) || [];
  const storePosts = useSyncStore((state) => state.posts);
  const remotePosts = useSyncStore((state) => state.remotePosts) || [];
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
        id: lastNotification.id || crypto.randomUUID?.() || String(Date.now()),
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
      /* store shape may vary */
    }
  }, [lastNotification, addNotification]);

  useEffect(() => {
    if (!lastMessage || typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('kliq365:message:new', { detail: lastMessage }));
    fetchMessageThreads()
      .then((data) => {
        const threads = Array.isArray(data?.threads) ? data.threads : [];
        setDmThreads(threads);
        setMessageUnread(threads.reduce((n, t) => n + (t.unread || 0), 0));
      })
      .catch(() => {});
  }, [lastMessage]);
  const profileShowcase = useSyncStore((state) => state.profileShowcase);
  const likedPostIds = useSyncStore((state) => state.likedPostIds) || [];
  const likedPosts = new Set(likedPostIds);
  const toggleLikePost = useSyncStore((state) => state.toggleLikePost);
  const addPost = useSyncStore((state) => state.addPost);
  const publishPost = useSyncStore((state) => state.publishPost);
  const loadMoreRemotePosts = useSyncStore((state) => state.loadMoreRemotePosts);
  const feedHasMore = useSyncStore((state) => state.feedHasMore);
  const feedLoadingMore = useSyncStore((state) => state.feedLoadingMore);

  useEffect(() => {
    setShowFullScreenProfile(location.pathname === '/profile');
  }, [location.pathname]);

  // Guests hitting private deep links go to login with return intent (not Showcase).
  useEffect(() => {
    if (!isGuestSession) return;
    if (activeTab !== 'messages' && activeTab !== 'notifications') return;
    const next = `${location.pathname}${location.search || ''}`;
    navigate(authPathWithNext(next), { replace: true });
  }, [isGuestSession, activeTab, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!user?.id || user.id === 'guest') {
      setDmThreads([]);
      setMessageUnread(0);
      return undefined;
    }
    let cancelled = false;
    const load = () => {
      fetchMessageThreads()
        .then((data) => {
          if (cancelled) return;
          const threads = Array.isArray(data?.threads) ? data.threads : [];
          setDmThreads(threads);
          setMessageUnread(threads.reduce((n, t) => n + (t.unread || 0), 0));
        })
        .catch(() => {
          if (!cancelled) {
            setDmThreads([]);
            setMessageUnread(0);
          }
        })
        .finally(() => {
          if (!cancelled) setDmThreadsLoading(false);
        });
    };
    setDmThreadsLoading(true);
    load();
    const id = setInterval(load, 45000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [user?.id, activeTab, location.pathname]);

  useEffect(() => {
    if (!chatUsername || !user?.id || user.id === 'guest') {
      setDmMessages([]);
      setDmPeer(null);
      return undefined;
    }
    let cancelled = false;
    setDmLoadingThread(true);
    setDmSendError('');
    fetchThreadWith(chatUsername)
      .then((data) => {
        if (cancelled) return;
        setDmPeer(data?.peer || null);
        setDmMessages(Array.isArray(data?.messages) ? data.messages : []);
      })
      .catch(() => {
        if (!cancelled) {
          setDmMessages([]);
          setDmPeer({ username: chatUsername, name: `@${chatUsername}`, avatar: '' });
        }
      })
      .finally(() => {
        if (!cancelled) setDmLoadingThread(false);
      });
    return () => {
      cancelled = true;
    };
  }, [chatUsername, user?.id]);

  const updatePost = useSyncStore((state) => state.updatePost);
  const addComment = useSyncStore((state) => state.addComment);
  const postComments = useSyncStore((state) => state.postComments) || {};
  const pinPost = useSyncStore((state) => state.pinPost);
  const unpinPost = useSyncStore((state) => state.unpinPost);
  const updateUser = useSyncStore((state) => state.updateUser);
  const logout = useSyncStore((state) => state.logout);
  const storeGroups = useSyncStore((state) => state.groups) || [];
  const addGroup = useSyncStore((state) => state.addGroup);
  const realUsers = useSyncStore((state) => state.realUsers) || [];
  const settings = useSyncStore((state) => state.settings) || {};
  const setSessionMode = useSyncStore((state) => state.setSessionMode);
  const sessionStats = useSyncStore((state) => state.sessionStats) || { startedAt: Date.now(), mode: 'explore', minutesByMode: { explore: 0, deep: 0, create: 0 }, postsCreatedThisSession: 0 };
  const incrementPostsCreatedThisSession = useSyncStore((state) => state.incrementPostsCreatedThisSession);
  const followUser = useSyncStore((state) => state.followUser);
  const unfollowUser = useSyncStore((state) => state.unfollowUser);
  const resolveProfileByUsername = useSyncStore((state) => state.resolveProfileByUsername);
  const storeNotifications = useSyncStore((state) => state.notifications) || [];
  const notificationUnread = storeNotifications.filter((n) => n && !n.read).length;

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
  const viewUserUsername = location.pathname.startsWith('/user/')
    ? decodeURIComponent(location.pathname.replace(/^\/user\//, '').split('/')[0] || '')
    : null;
  const viewUser = viewUserUsername ? getUserByUsername(viewUserUsername) : null;
  const isOwnProfileRoute =
    !!user?.username &&
    !!viewUser?.username &&
    (user.username || '').toLowerCase() === (viewUser.username || '').toLowerCase();
  const isFollowingViewUser = viewUser
    ? followingUsernames.includes((viewUser.username || '').toLowerCase())
    : false;

  useEffect(() => {
    if (!viewUserUsername) {
      setProfileRouteResolved(false);
      setProfileRouteLoading(false);
      return;
    }
    const un = String(viewUserUsername).trim();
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
    resolveProfileByUsername(un).then((ok) => {
      if (cancelled) return;
      setProfileRouteLoading(false);
      setProfileRouteResolved(true);
      if (!ok) {
        /* API miss — user stays null; not-found UI shows */
      }
    });
    return () => {
      cancelled = true;
    };
  }, [viewUserUsername, realUsers, user?.username, resolveProfileByUsername]);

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

  // Stories from seed users (KLIQ365 community)
  const stories = getUsersAsStories(user?.avatar);

  // Real posts only — no sample/demo content; sort newest first (Facebook-style)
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
  const postsRaw = [...remotePosts, ...storePosts].sort(sortByTime);
  const sessionMode = settings.sessionMode || 'explore';
  const posts = sessionMode === 'deep'
    ? postsRaw.filter(
        (p) =>
          p.user?.username &&
          followingUsernames.includes((p.user.username || '').toLowerCase()),
      )
    : sessionMode === 'create'
      ? postsRaw.slice(0, 5)
      : feedMode === 'following'
        ? postsRaw.filter(
            (p) =>
              p.user?.username &&
              followingUsernames.includes((p.user.username || '').toLowerCase()),
          )
        : postsRaw;

  // Live streams — only real rooms when wired; never fake viewer counts
  const liveStreams = [];

  // Trending tags — populated from real post hashtags in the future
  const trending = [];

  // Suggested users — people you may know (not already following)
  const suggestions = realUsers
    .filter((u) => {
      const un = (u.username || '').toLowerCase();
      if (!un || un === (user?.username || '').toLowerCase()) return false;
      return !followingUsernames.includes(un);
    })
    .slice(0, 8)
    .map((u) => ({ ...u, mutuals: 0 }));

  const isSamplePost = (id) => typeof id === 'string' && id.startsWith('sample-');

  const toggleLike = (postId) => {
    const post = posts.find(p => p.id === postId);
    if (!post) return;
    const isCurrentlyLiked = likedPosts.has(postId);
    toggleLikePost(postId);
    if (!isSamplePost(postId)) {
      updatePost(postId, { likes: Math.max(0, (post.likes || 0) + (isCurrentlyLiked ? -1 : 1)) });
    }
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

  const theme = darkMode ? {
    bg: 'bg-[#0a0a0f]',
    bgSecondary: 'bg-[#12121a]',
    bgTertiary: 'bg-[#1a1a25]',
    bgCard: 'bg-[#14141f]/90',
    text: 'text-white',
    textSecondary: 'text-gray-400',
    textMuted: 'text-gray-500',
    border: 'border-white/10',
    hover: 'hover:bg-white/5',
  } : {
    bg: 'bg-[#f8fafc]',
    bgSecondary: 'bg-white',
    bgTertiary: 'bg-gray-50',
    bgCard: 'bg-white/95',
    text: 'text-gray-900',
    textSecondary: 'text-gray-600',
    textMuted: 'text-gray-400',
    border: 'border-gray-200',
    hover: 'hover:bg-gray-100',
  };

  // Story Circle Component
  const StoryCircle = ({ story, onClick }) => {
    // Only use profile link for "Add Story" (own, no story); stories with content open the viewer
    const profileUrl = !story.hasStory && story.isOwn ? '/profile' : null;
    const avatarEl = (
      <div className={`relative ${story.hasStory ? 'p-[3px]' : 'p-[3px]'} rounded-full ${
        story.isLive 
          ? 'bg-gradient-to-tr from-red-500 via-pink-500 to-purple-500 animate-pulse' 
          : story.hasStory 
            ? 'bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600' 
            : 'bg-gray-700/50'
      }`}>
        <div className={`p-[2px] ${darkMode ? 'bg-[#0a0a0f]' : 'bg-[#f8fafc]'} rounded-full`}>
          <div className="relative">
            <img 
              src={blobDisplayUrl(story.avatar)} 
              alt={story.username}
              className="w-16 h-16 md:w-[74px] md:h-[74px] rounded-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            {story.isLive && (
              <motion.div
                className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-gradient-to-r from-red-500 to-pink-500 rounded-md text-[10px] font-bold text-white uppercase tracking-wider shadow-lg"
                animate={{ opacity: [1, 0.7, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                Live
              </motion.div>
            )}
            {story.isOwn && !story.hasStory && (
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full flex items-center justify-center border-2 border-[#0a0a0f] shadow-lg">
                <PlusSquare className="w-3.5 h-3.5 text-white" />
              </div>
            )}
          </div>
        </div>
      </div>
    );
    return (
    <motion.div
      className="flex flex-col items-center gap-2 cursor-pointer group"
      onClick={() => !profileUrl && onClick(story)}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      {profileUrl ? <Link to={profileUrl} className="block" onClick={(e) => e.stopPropagation()}>{avatarEl}</Link> : avatarEl}
      <span className={`text-xs font-medium truncate max-w-[72px] ${story.isOwn ? theme.textSecondary : theme.text}`}>
        {story.isOwn ? 'Add Story' : story.username}
      </span>
    </motion.div>
    );
  };

  // Enhanced Post Card Component (Facebook-style: like, comment, share)
  const PostCard = ({ post, index }) => {
    const [showComments, setShowComments] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [isMuted, setIsMuted] = useState(true);
    const isLiked = likedPosts.has(post.id);
    const isSaved = savedPosts.has(post.id);
    const isPinned = profileShowcase?.pinned_posts?.includes(post.id);
    const isOwnPost = post.user?.username === user?.username;
    const comments = postComments[post.id] || [];

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.06 }}
        className="relative"
      >
        <div className="p-[1px] rounded-[30px] bg-gradient-to-br from-indigo-600/40 via-purple-500/30 to-cyan-400/40 shadow-[0_18px_45px_rgba(15,23,42,0.65)] hover:shadow-[0_24px_65px_rgba(30,64,175,0.85)] transition-all duration-500">
          <div className={`${theme.bgCard} backdrop-blur-2xl rounded-[26px] border ${theme.border} overflow-hidden`}>
        {/* Post Header */}
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {post.user?.username ? (
              <Link
                to={`/user/${post.user.username}`}
                className="flex items-center gap-3 hover:opacity-90 transition-opacity"
              >
                <div className="relative">
                  <div className="p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full">
                    <img
                      src={blobDisplayUrl(post.user.avatar)}
                      alt={post.user.name}
                      className="w-11 h-11 rounded-full object-cover border-2 border-[#14141f]"
                    />
                  </div>
                  {post.user.verified && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold ${theme.text}`}>{post.user.name}</span>
                    {post.user.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          post.user.badge === 'creator'
                            ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-400'
                            : 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-cyan-400'
                        }`}
                      >
                        {post.user.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm ${theme.textMuted}`}>@{post.user.username}</span>
                    {post.location && (
                      <>
                        <span className={theme.textMuted}>·</span>
                        <span className={`text-sm ${theme.textMuted}`}>{post.location}</span>
                      </>
                    )}
                    <span className={theme.textMuted}>·</span>
                    <span className={`text-sm ${theme.textMuted}`}>{post.timestamp}</span>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full">
                    <img
                      src={blobDisplayUrl(post.user.avatar)}
                      alt={post.user.name}
                      className="w-11 h-11 rounded-full object-cover border-2 border-[#14141f]"
                    />
                  </div>
                  {post.user.verified && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold ${theme.text}`}>{post.user.name}</span>
                    {post.user.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          post.user.badge === 'creator'
                            ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-400'
                            : 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-cyan-400'
                        }`}
                      >
                        {post.user.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm ${theme.textMuted}`}>@{post.user.username}</span>
                    {post.location && (
                      <>
                        <span className={theme.textMuted}>·</span>
                        <span className={`text-sm ${theme.textMuted}`}>{post.location}</span>
                      </>
                    )}
                    <span className={theme.textMuted}>·</span>
                    <span className={`text-sm ${theme.textMuted}`}>{post.timestamp}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            {isOwnPost && (
              <motion.button
                onClick={() => isPinned ? unpinPost(post.id) : pinPost(post.id)}
                className={`p-2 rounded-full ${theme.hover} transition-colors`}
                whileTap={{ scale: 0.9 }}
                title={isPinned ? 'Unpin from profile' : 'Pin to profile'}
              >
                {isPinned ? (
                  <PinOff className={`w-5 h-5 ${theme.textSecondary}`} />
                ) : (
                  <Pin className={`w-5 h-5 ${theme.textSecondary}`} />
                )}
              </motion.button>
            )}
            <button className={`p-2 rounded-full ${theme.hover} transition-colors`}>
              <MoreHorizontal className={`w-5 h-5 ${theme.textSecondary}`} />
            </button>
          </div>
        </div>

        {/* Post Content */}
        <div className="px-4 pb-3">
          <p className={`${theme.text} text-[15px] leading-relaxed`}>
            {post.content}
          </p>
        </div>

        {/* Post Media */}
        {post.media && post.media.length > 0 && (
          <div className={`relative ${post.media.length > 1 ? 'grid grid-cols-2 gap-1' : ''}`}>
            {post.media.map((media, idx) => (
              <div key={idx} className="relative aspect-square overflow-hidden group cursor-pointer" onClick={() => setFullscreenPost(post)}>
                <img 
                  src={media.url} 
                  alt="" 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {media.type === 'video' && (
                  <>
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                      <motion.div
                        className="w-16 h-16 bg-white/90 backdrop-blur-md rounded-full flex items-center justify-center shadow-2xl cursor-pointer"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <Play className="w-8 h-8 text-gray-900 ml-1" fill="currentColor" />
                      </motion.div>
                    </div>
                    <div className="absolute bottom-3 right-3 flex items-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                        className="p-2 bg-black/50 backdrop-blur-md rounded-full"
                      >
                        {isMuted ? <VolumeX className="w-4 h-4 text-white" /> : <Volume2 className="w-4 h-4 text-white" />}
                      </button>
                    </div>
                  </>
                )}
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); setFullscreenPost(post); }}
                    className="p-2 bg-black/50 backdrop-blur-md rounded-full"
                  >
                    <Maximize2 className="w-4 h-4 text-white" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Post Actions */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1">
              <motion.button
                onClick={() => toggleLike(post.id)}
                className={`p-2.5 rounded-full transition-all duration-300 ${isLiked ? 'bg-red-500/20' : theme.hover}`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Heart
                  className={`w-6 h-6 transition-all duration-300 ${
                    isLiked ? 'text-red-500 fill-red-500' : theme.textSecondary
                  }`}
                />
              </motion.button>
              <motion.button
                className={`p-2.5 rounded-full ${theme.hover} transition-colors`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowComments(!showComments)}
              >
                <MessageCircle className={`w-6 h-6 ${theme.textSecondary}`} />
              </motion.button>
              <motion.button
                onClick={() => {
                  const base = typeof window !== 'undefined' ? window.location.origin : 'https://kliq365.com';
                  const url = `${base}/?post=${encodeURIComponent(String(post.id))}`;
                  if (navigator.share) {
                    navigator.share({ title: 'Post on Kliq365', url, text: String(post.content ?? '').slice(0, 100) }).catch(() => { navigator.clipboard?.writeText(url); });
                  } else {
                    navigator.clipboard?.writeText(url);
                  }
                }}
                className={`p-2.5 rounded-full ${theme.hover} transition-colors`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                title="Share post"
              >
                <Send className={`w-6 h-6 ${theme.textSecondary}`} />
              </motion.button>
              {post.hasGift && (
                <motion.button
                  className="p-2.5 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <Gift className="w-6 h-6 text-amber-400" />
                </motion.button>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <motion.button
                  className={`p-2.5 rounded-full transition-all duration-300 ${collectionsSave[post.id] ? 'bg-amber-500/20' : theme.hover}`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  title="Save to Collection"
                >
                  <FolderPlus className={`w-6 h-6 ${collectionsSave[post.id] ? 'text-amber-400' : theme.textSecondary}`} />
                </motion.button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className={`min-w-[200px] ${darkMode ? 'bg-[#14141f] border-white/10' : ''}`}>
                <DropdownMenuLabel className={theme.text}>Save to Collection</DropdownMenuLabel>
                <DropdownMenuSeparator className={darkMode ? 'bg-white/10' : ''} />
                {[
                  { id: 'videos', icon: Video, label: 'Videos' },
                  { id: 'music', icon: Music, label: 'Music' },
                  { id: 'art', icon: Camera, label: 'Art & Photography' },
                ].map((c) => (
                  <DropdownMenuItem
                    key={c.id}
                    onClick={() => setCollectionsSave((s) => ({ ...s, [post.id]: s[post.id] === c.id ? null : c.id }))}
                    className={theme.text}
                  >
                    <c.icon className="w-4 h-4 mr-2" />
                    {c.label}
                    {collectionsSave[post.id] === c.id && <Check className="w-4 h-4 ml-auto text-emerald-400" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <motion.button
              onClick={() => toggleSave(post.id)}
              className={`p-2.5 rounded-full transition-all duration-300 ${isSaved ? 'bg-indigo-500/20' : theme.hover}`}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <Bookmark
                className={`w-6 h-6 transition-all duration-300 ${
                  isSaved ? 'text-indigo-400 fill-indigo-400' : theme.textSecondary
                }`}
              />
            </motion.button>
          </div>

          {/* Engagement Stats */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="w-5 h-5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 border-2 border-[#14141f]" />
                ))}
              </div>
              <span className={`text-sm font-semibold ${theme.text}`}>
                {(isSamplePost(post.id) ? (post.likes || 0) + (isLiked ? 1 : 0) : (post.likes || 0)).toLocaleString()} likes
              </span>
            </div>
            {post.views && (
              <div className="flex items-center gap-1">
                <Eye className={`w-4 h-4 ${theme.textMuted}`} />
                <span className={`text-sm ${theme.textMuted}`}>{post.views.toLocaleString()} views</span>
              </div>
            )}
            <button
              onClick={() => setShowComments(!showComments)}
              className={`text-sm ${theme.textMuted} hover:${theme.textSecondary} transition-colors`}
            >
              View all {(post.comments ?? 0).toLocaleString()} comments
            </button>
            {/* Comments section (Facebook-style) */}
            {showComments && (
              <div className={`mt-4 pt-4 border-t ${theme.border}`}>
                {comments.length > 0 && (
                  <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
                    {comments.map((c) => (
                      <div key={c.id} className="flex gap-3">
                        <img src={blobDisplayUrl(c.user?.avatar)} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                        <div className={`flex-1 min-w-0 rounded-2xl px-3 py-2 ${darkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
                          <p className={`text-sm font-semibold ${theme.text}`}>{c.user?.name}</p>
                          <p className={`text-sm ${theme.text}`}>{c.text}</p>
                          <p className={`text-xs mt-1 ${theme.textMuted}`}>{c.timestamp}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <SessionAvatar user={user} alt="" className="w-8 h-8 rounded-full shrink-0" />
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && commentText.trim()) {
                        addComment(post.id, {
                          id: `c-${Date.now()}`,
                          user: { name: user?.name ?? '', username: user?.username ?? '', avatar: user?.avatar },
                          text: commentText.trim(),
                          timestamp: 'Just now',
                        });
                        setCommentText('');
                      }
                    }}
                    className={`flex-1 px-3 py-2 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode ? 'bg-white/5 text-white placeholder-gray-400' : 'bg-gray-100 text-gray-900 placeholder-gray-500'}`}
                  />
                  <motion.button
                    onClick={() => {
                      if (commentText.trim()) {
                        addComment(post.id, {
                          id: `c-${Date.now()}`,
                          user: { name: user?.name ?? '', username: user?.username ?? '', avatar: user?.avatar },
                          text: commentText.trim(),
                          timestamp: 'Just now',
                        });
                        setCommentText('');
                      }
                    }}
                    disabled={!commentText.trim()}
                    className={`px-4 py-2 rounded-xl font-semibold text-sm ${commentText.trim() ? 'bg-indigo-500 text-white' : theme.textMuted + ' opacity-50'}`}
                  >
                    Comment
                  </motion.button>
                </div>
              </div>
            )}
          </div>
        </div>
          </div>
        </div>
      </motion.div>
    );
  };

  // Live Stream Card - links to real Agora stream room
  const LiveStreamCard = ({ stream, navigate }) => {
    const channel = stream.user || `stream-${stream.id}`;
    return (
    <Link to={`/live/room/${channel}`}>
    <motion.div
      className="relative min-w-[320px] h-48 rounded-2xl overflow-hidden cursor-pointer group"
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <img
        src={stream.thumbnail}
        alt={stream.title}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      
      {/* Live Badge */}
      <div className="absolute top-3 left-3 flex items-center gap-2">
        <motion.div
          className="relative"
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="px-3 py-1.5 bg-red-500 rounded-lg text-xs font-bold text-white flex items-center gap-1.5 shadow-lg">
            <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
            LIVE
          </div>
        </motion.div>
        <div className="px-2 py-1 bg-black/50 backdrop-blur-md rounded-lg text-xs font-medium text-white flex items-center gap-1">
          <Users className="w-3 h-3" />
          {stream.viewers.toLocaleString()}
        </div>
      </div>

      {/* Category Badge */}
      <div className="absolute top-3 right-3">
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
          stream.category === 'Gaming' ? 'bg-purple-500/80' : 
          stream.category === 'Music' ? 'bg-pink-500/80' : 'bg-orange-500/80'
        } text-white backdrop-blur-md`}>
          {stream.category}
        </span>
      </div>

      {/* Stream Info — profile control avoids nested <a> inside the live room link */}
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <div className="flex items-center gap-3">
          {stream.user ? (
            <button
              type="button"
              className="relative block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              aria-label={`View ${stream.user}'s profile`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                navigate(`/user/${stream.user}`);
              }}
            >
              <img src={blobDisplayUrl(stream.avatar)} alt="" className="w-10 h-10 rounded-full border-2 border-white/30" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-[#14141f]" />
            </button>
          ) : (
            <span className="relative block" aria-hidden>
              <img src={blobDisplayUrl(stream.avatar)} alt="" className="w-10 h-10 rounded-full border-2 border-white/30" />
            </span>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold truncate">{stream.title}</p>
            <p className="text-white/70 text-sm">@{stream.user}</p>
          </div>
        </div>
      </div>
    </motion.div>
    </Link>
  );
  };

  // Bigo-style Groups Section - Premium immersive design
  const GroupsSection = ({ theme, darkMode, groupsFilter, setGroupsFilter, allGroups, onCreateGroup, navigate }) => {
    const filtered = groupsFilter === 'all'
      ? allGroups
      : groupsFilter === 'live'
        ? allGroups.filter((g) => g.is_live)
        : allGroups.filter((g) => g.type === groupsFilter);
    const liveGroups = allGroups.filter((g) => g.is_live);
    const categories = [
      { id: 'all', label: 'All Rooms', icon: Users, gradient: 'from-slate-500 to-gray-600' },
      { id: 'live', label: 'Live Now', icon: Radio, gradient: 'from-red-500 to-rose-600' },
      { id: 'stream', label: 'Live Stream', icon: Video, gradient: 'from-violet-500 to-purple-600' },
      { id: 'video_chat', label: 'Video Chat', icon: Video, gradient: 'from-indigo-500 to-blue-600' },
      { id: 'voice', label: 'Voice', icon: Mic, gradient: 'from-amber-500 to-orange-600' },
    ];
    const typeLabel = (t) => ({ stream: 'Stream', video_chat: 'Video Chat', voice: 'Voice' }[t] || t);
    return (
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8 -mx-4 md:mx-0"
      >
        {/* Hero - Full-bleed Bigo-style */}
        <div className="relative overflow-hidden rounded-3xl md:rounded-[2rem] border border-white/10 overflow-hidden" style={{ boxShadow: darkMode ? '0 25px 80px -20px rgba(99, 102, 241, 0.25)' : '0 20px 60px -15px rgba(0,0,0,0.15)' }}>
          <div className="relative h-64 md:h-80">
            <img src="https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1400" alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-900/40 via-transparent to-purple-900/30" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-10">
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                <div>
                  <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight drop-shadow-2xl">Groups</h1>
                  <p className="text-white/80 text-base md:text-lg mt-2 max-w-xl">Stream live, video chat with friends, and converse in real time. Create rooms for any vibe.</p>
                </div>
                <motion.button
                  onClick={onCreateGroup}
                  className="self-start px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-bold shadow-xl shadow-indigo-500/40 flex items-center gap-3 hover:shadow-indigo-500/50 transition-shadow"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <PlusSquare className="w-6 h-6" />
                  Create Group
                </motion.button>
              </div>
            </div>
            <div className="absolute top-4 right-4 flex items-center gap-2 px-4 py-2 rounded-full bg-black/50 backdrop-blur-xl border border-white/10">
              <Users className="w-5 h-5 text-indigo-400" />
              <span className="font-bold text-white">{allGroups.length}</span>
              <span className="text-white/70 text-sm">rooms</span>
            </div>
          </div>
        </div>

        {/* Featured Live - Bigo premium cards */}
        {liveGroups.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold flex items-center gap-3">
                <motion.span className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-500/20 border border-red-500/30">
                  <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span className={theme.text}>Live Now</span>
                </motion.span>
              </h2>
              <span className={`text-sm ${theme.textMuted}`}>{liveGroups.length} rooms streaming</span>
            </div>
            <div className="flex gap-5 overflow-x-auto scrollbar-hide pb-4 -mx-1 px-1">
              {liveGroups.slice(0, 6).map((g, i) => (
                <Link key={g.id} to={`/groups/room/${g.slug}`} className="flex-shrink-0 w-72 md:w-80 group">
                  <motion.div
                    className="relative rounded-2xl overflow-hidden border-2 border-white/10 bg-black/30 backdrop-blur-xl transition-all duration-300 group-hover:border-indigo-500/50 group-hover:shadow-2xl group-hover:shadow-indigo-500/20"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ y: -6, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}
                  >
                    <div className="aspect-[4/3] relative overflow-hidden">
                      <img src={g.cover || g.cover_photo} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <span className="px-3 py-1.5 rounded-xl bg-red-500/90 backdrop-blur flex items-center gap-2 text-xs font-bold text-white shadow-lg">
                          <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                          LIVE
                        </span>
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold ${g.type === 'stream' ? 'bg-violet-500/80' : g.type === 'voice' ? 'bg-amber-500/80' : 'bg-indigo-500/80'} text-white`}>
                          {typeLabel(g.type)}
                        </span>
                      </div>
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur text-white text-sm font-medium">
                        <Users className="w-4 h-4" />
                        {(g.viewers || g.viewer_count || 0).toLocaleString()}
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <p className="font-bold text-white text-lg drop-shadow-lg">{g.name}</p>
                        <p className="text-white/80 text-sm mt-0.5">{g.category} · {(g.member_count || 0).toLocaleString()} members</p>
                        <p className="text-white/60 text-xs mt-1 truncate">{g.description}</p>
                      </div>
                    </div>
                  </motion.div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Category pills - Bigo style */}
        <div className={`rounded-2xl p-2 border ${theme.border} ${theme.bgCard} backdrop-blur-xl`}>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <motion.button
                key={c.id}
                onClick={() => setGroupsFilter(c.id)}
                className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-semibold transition-all ${
                  groupsFilter === c.id ? `bg-gradient-to-r ${c.gradient} text-white shadow-lg` : theme.hover
                } ${theme.text}`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <c.icon className="w-4 h-4" />
                {c.label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Grid - Premium cards */}
        <div className={`rounded-3xl border ${theme.border} p-6 md:p-8 ${theme.bgCard} backdrop-blur-xl`}>
          {filtered.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {filtered.map((g, i) => (
                <Link key={g.id} to={`/groups/room/${g.slug}`} className="block group">
                  <motion.div
                    className={`relative rounded-2xl overflow-hidden border ${theme.border} transition-all duration-300 group-hover:shadow-xl group-hover:shadow-indigo-500/10 group-hover:border-indigo-500/30`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="aspect-[4/3] relative">
                      <img src={g.cover || g.cover_photo || `https://images.unsplash.com/photo-1557683316-973673baf926?w=400`} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                      {g.is_live && (
                        <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-red-500 flex items-center gap-1.5 text-[10px] font-bold text-white">
                          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                          LIVE
                        </div>
                      )}
                      <span className={`absolute top-2 right-2 px-2 py-0.5 rounded-lg text-[10px] font-medium ${g.type === 'stream' ? 'bg-violet-500/90' : g.type === 'voice' ? 'bg-amber-500/90' : 'bg-indigo-500/90'} text-white`}>
                        {typeLabel(g.type)}
                      </span>
                      <div className="absolute bottom-0 left-0 right-0 p-3">
                        <p className={`font-bold text-sm ${theme.text}`}>{g.name}</p>
                        <p className={`text-xs ${theme.textMuted} mt-0.5`}>
                          {(g.viewers || g.viewer_count || 0) > 0 && <span className="text-indigo-400 font-medium">{(g.viewers || g.viewer_count).toLocaleString()} watching</span>}
                          {(g.viewers || g.viewer_count || 0) > 0 && ' · '}
                          {(g.member_count || 0).toLocaleString()} members
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </Link>
              ))}
            </div>
          ) : (
            <div className={`py-20 text-center ${theme.textMuted}`}>
              <div className="w-24 h-24 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
                <Users className="w-12 h-12 text-indigo-500" />
              </div>
              <p className="text-lg font-medium">No groups match this filter.</p>
              <p className="text-sm mt-1">Be the first to create a room!</p>
              <motion.button onClick={onCreateGroup} className="mt-6 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-bold shadow-lg shadow-indigo-500/30" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                Create Group
              </motion.button>
            </div>
          )}
        </div>
      </motion.section>
    );
  };

  const CreateGroupModal = ({ show, onClose, theme, addGroup, user, navigate }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [type, setType] = useState('video_chat');
    const [category, setCategory] = useState('Social');
    const [coverChoice, setCoverChoice] = useState(0);
    const coverOptions = [
      'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800',
      'https://images.unsplash.com/photo-1557683316-973673baf926?w=800',
      'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=800',
      'https://images.unsplash.com/photo-1634017839464-5c339bbe3c86?w=800',
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800',
    ];
    if (!show) return null;
    const handleCreate = () => {
      if (!name.trim()) return;
      const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const group = {
        id: `grp_${Date.now()}`,
        name: name.trim(),
        slug,
        description: description.trim() || null,
        type,
        category,
        cover: coverOptions[coverChoice] || coverOptions[0],
        avatar: coverOptions[coverChoice] || coverOptions[0],
        admin: user?.username,
        member_count: 1,
        viewers: 0,
        is_live: true, // Creator joins = room goes live
      };
      addGroup(group);
      onClose();
      navigate(`/groups/room/${slug}`);
    };
    const typeOptions = [
      { id: 'stream', label: 'Live Stream', desc: 'Broadcast to many', icon: Video },
      { id: 'video_chat', label: 'Video Chat', desc: 'Multi-cam conversation', icon: Users },
      { id: 'voice', label: 'Voice', desc: 'Audio-only, low bandwidth', icon: Mic },
    ];
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4" onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className={`${theme.bgCard} rounded-3xl w-full max-w-xl p-6 md:p-8 border ${theme.border} shadow-2xl`}
          onClick={(e) => e.stopPropagation()}
          style={{ boxShadow: '0 25px 80px -20px rgba(99, 102, 241, 0.35)' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className={`text-2xl font-bold ${theme.text}`}>Create Group</h2>
            <button onClick={onClose} className={`p-2 rounded-xl ${theme.hover}`}><X className="w-5 h-5" /></button>
          </div>
          <p className={`text-sm ${theme.textMuted} mb-6`}>Create a room to stream, video chat, or voice call with friends.</p>
          <div className="space-y-5">
            <div>
              <label className={`block text-sm font-semibold mb-1.5 ${theme.text}`}>Group name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Late Night Vibes"
                className={`w-full py-3.5 px-4 rounded-xl border ${theme.border} ${theme.bg} ${theme.text} placeholder:${theme.textMuted} focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent`}
              />
            </div>
            <div>
              <label className={`block text-sm font-semibold mb-1.5 ${theme.text}`}>Description (optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's this group about? Stream, chat, or just hang out..."
                rows={2}
                className={`w-full py-3 px-4 rounded-xl border ${theme.border} ${theme.bg} ${theme.text} placeholder:${theme.textMuted} focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none`}
              />
            </div>
            <div>
              <label className={`block text-sm font-semibold mb-2 ${theme.text}`}>Room type</label>
              <div className="grid grid-cols-3 gap-3">
                {typeOptions.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setType(t.id)}
                    className={`p-4 rounded-xl text-left transition-all ${
                      type === t.id ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30' : theme.hover
                    } ${theme.text}`}
                  >
                    <t.icon className="w-5 h-5 mb-2" />
                    <span className="block font-semibold text-sm">{t.label}</span>
                    <span className={`block text-xs mt-0.5 ${type === t.id ? 'text-white/80' : theme.textMuted}`}>{t.desc}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={`block text-sm font-semibold mb-1.5 ${theme.text}`}>Cover image</label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {coverOptions.map((url, i) => (
                  <button key={i} onClick={() => setCoverChoice(i)} className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${coverChoice === i ? 'border-indigo-500 ring-2 ring-indigo-500/30' : theme.border}`}>
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={`block text-sm font-semibold mb-1.5 ${theme.text}`}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`w-full py-3 px-4 rounded-xl border ${theme.border} ${theme.bg} ${theme.text} focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              >
                {['Social', 'Creative', 'Gaming', 'Tech', 'Business', 'Health', 'Music'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <motion.button
            onClick={handleCreate}
            disabled={!name.trim()}
            className="mt-8 w-full py-4 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/30"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            Create & Join Room
          </motion.button>
        </motion.div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen ${theme.bg} transition-colors duration-300`}>
      <SEOEnhanced
        title="KLIQ365 · Feed, live & video"
        description="KLIQ365: feed, live & video in one app. Join free."
        keywords="KLIQ365, social media, feed, live streaming, reels, messaging, discover"
      />
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute top-0 left-1/4 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[120px] ${darkMode ? 'opacity-100' : 'opacity-30'}`} />
        <div className={`absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] ${darkMode ? 'opacity-100' : 'opacity-30'}`} />
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-600/5 rounded-full blur-[150px] ${darkMode ? 'opacity-100' : 'opacity-20'}`} />
      </div>

      {/* Top Navigation Bar */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className={`fixed top-0 left-0 right-0 z-50 ${darkMode ? 'glass-effect' : 'glass-effect-light'} border-b ${theme.border}`}
      >
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3" aria-label="KLIQ365 home">
            <div className="relative">
              <img 
                src="/kliq365_logo.png" 
                alt="" 
                className="w-10 h-10 rounded-xl object-contain shadow-lg shadow-indigo-500/30"
                aria-hidden
              />
              <div className="absolute -inset-1 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-xl opacity-30 blur-lg animate-pulse" />
            </div>
            <span className={`text-2xl font-black tracking-tight ${theme.text} hidden sm:block`}>
              KLIQ<span className="text-gradient">365</span>
            </span>
          </Link>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-xl mx-8">
            <div className="relative w-full group">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl opacity-0 group-focus-within:opacity-100 blur transition-opacity" />
              <div className={`relative flex items-center ${darkMode ? 'bg-white/5' : 'bg-gray-100'} rounded-2xl border ${theme.border} focus-within:border-indigo-500/50 transition-all`}>
                <Search className={`w-5 h-5 ${theme.textMuted} ml-4`} />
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
                  className={`w-full py-3 px-3 bg-transparent ${theme.text} placeholder:${theme.textMuted} focus:outline-none`}
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setShowSearchResults(false);
                    }}
                    className="mr-2 p-1 rounded-lg hover:bg-white/10"
                  >
                    <X className={`w-4 h-4 ${theme.textMuted}`} />
                  </button>
                )}
                <div className="hidden lg:flex items-center gap-1 px-3 py-1.5 mr-2 rounded-lg bg-white/5 border border-white/10">
                  <span className="text-xs text-gray-400">⌘</span>
                  <span className="text-xs text-gray-400">K</span>
                </div>
              </div>
              {/* Search Results Dropdown */}
              {showSearchResults && searchResults.length > 0 && (
                <div className={`absolute top-full mt-2 w-full ${theme.bgCard} rounded-2xl border ${theme.border} shadow-2xl z-50 max-h-96 overflow-y-auto`}>
                  <div className="p-2">
                    <div className={`px-3 py-2 text-xs font-semibold ${theme.textMuted} uppercase`}>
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
                          <div className={`font-semibold ${theme.text} truncate`}>{u.name || u.username}</div>
                          <div className={`text-sm ${theme.textMuted} truncate`}>@{u.username}</div>
                          {u.bio && (
                            <div className={`text-xs ${theme.textMuted} truncate mt-0.5`}>{u.bio}</div>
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
                <div className={`absolute top-full mt-2 w-full ${theme.bgCard} rounded-2xl border ${theme.border} shadow-2xl z-50 p-4`}>
                  <div className={`text-center ${theme.textMuted}`}>
                    <p className="text-sm">No users found</p>
                    <p className="text-xs mt-1">Try searching by name, username, or email</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <Link to="/kliq-pro" aria-label="Kliq Pro — premium features">
              <motion.span
                className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-300 font-semibold rounded-xl hover:from-amber-500/30 hover:to-orange-500/30 transition-all"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Crown className="w-5 h-5" aria-hidden />
                <span>Kliq Pro</span>
              </motion.span>
            </Link>
            <motion.button
              onClick={() => requireAccount(() => setShowCreatePost(true))}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-indigo-500/30 transition-all"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <PlusSquare className="w-5 h-5" />
              <span>Create</span>
            </motion.button>
            
            <motion.button
              type="button"
              onClick={() => updateSettings({ theme: darkMode ? 'light' : 'dark' })}
              className={`p-3 rounded-xl ${theme.hover} transition-colors`}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-5 h-5 text-amber-400" aria-hidden /> : <Moon className="w-5 h-5 text-indigo-500" aria-hidden />}
            </motion.button>

            <Link
              to={isGuestSession ? authPathWithNext('/messages') : '/messages'}
              className="relative block"
              aria-label="Messages"
            >
              <motion.span
                className={`inline-flex p-3 rounded-xl ${theme.hover} transition-colors cursor-pointer`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <MessageCircle className={`w-5 h-5 ${theme.textSecondary}`} aria-hidden />
              {messageUnread > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full flex items-center justify-center"
                >
                  {messageUnread > 99 ? '99+' : messageUnread}
                </motion.span>
              )}
              </motion.span>
            </Link>

            <Link
              to={isGuestSession ? authPathWithNext('/notifications') : '/notifications'}
              className="relative block"
              aria-label="Notifications"
            >
              <motion.span
                className={`inline-flex p-3 rounded-xl ${theme.hover} transition-colors cursor-pointer`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Bell className={`w-5 h-5 ${theme.textSecondary}`} aria-hidden />
              {notificationUnread > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full flex items-center justify-center"
                >
                  {notificationUnread > 99 ? '99+' : notificationUnread}
                </motion.span>
              )}
              </motion.span>
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <motion.button
                  className="relative ml-1 block rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <div className="p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full">
                    <SessionAvatar
                      user={user}
                      alt="Profile"
                      className="w-10 h-10 rounded-full border-2 border-[#0a0a0f]"
                    />
                  </div>
                  {!isGuestSession && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-[#0a0a0f]" />
                  )}
                </motion.button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className={`w-80 p-0 ${darkMode ? 'bg-[#14141f] border-white/10' : 'bg-white border-gray-200'}`}
              >
                {/* Profile section */}
                <div className={`p-4 border-b ${darkMode ? 'border-white/10' : 'border-gray-200'}`}>
                  <Link
                    to={isGuestSession ? authPathWithNext(`${location.pathname}${location.search || ''}`) : '/profile'}
                    onClick={() => {
                      if (isGuestSession) return;
                      setShowFullScreenProfile(true);
                      navigate('/profile');
                    }}
                    className="flex items-center gap-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <SessionAvatar user={user} alt="" className="w-12 h-12 rounded-full" />
                    <span className={`font-semibold ${theme.text}`}>
                      {isGuestSession ? 'Sign in' : user.name}
                    </span>
                  </Link>
                  <Link
                    to="/profile"
                    className="flex items-center gap-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${darkMode ? 'bg-white/10' : 'bg-gray-200'}`}>
                      <Users className="w-6 h-6 text-gray-500" />
                    </div>
                    <span className={`text-sm ${theme.textMuted}`}>See all profiles</span>
                  </Link>
                </div>
                {/* Main menu */}
                <div className="py-2">
                  {user?.role === 'admin' && (
                    <Link to="/admin/agents" className={`flex items-center justify-between px-4 py-2.5 text-sm hover:bg-white/5 ${theme.text}`}>
                      <span>Business Suite</span>
                      <ExternalLink className="w-4 h-4 opacity-60" />
                    </Link>
                  )}
                  <button onClick={() => { setShowEditProfile(true); }} className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-white/5 ${theme.text} text-left`}>
                    <span>Settings & privacy</span>
                    <ChevronRight className="w-4 h-4 opacity-60" />
                  </button>
                  <Link to="/help" className={`flex items-center justify-between px-4 py-2.5 text-sm hover:bg-white/5 ${theme.text}`}>
                    <span>Help & support</span>
                    <ChevronRight className="w-4 h-4 opacity-60" />
                  </Link>
                  <button onClick={() => updateSettings({ theme: darkMode ? 'light' : 'dark' })} className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-white/5 ${theme.text} text-left`}>
                    <span>Display & accessibility</span>
                    <ChevronRight className="w-4 h-4 opacity-60" />
                  </button>
                  <a href="mailto:feedback@kliq365.com" className={`flex items-center justify-between px-4 py-2.5 text-sm hover:bg-white/5 ${theme.text}`}>
                    <span>Give feedback</span>
                    <span className="text-xs opacity-60">⌘B</span>
                  </a>
                  <button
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
                    className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-white/5 ${theme.text} text-left`}
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log out</span>
                  </button>
                </div>
                {/* Footer links */}
                <div className={`px-4 py-3 border-t ${darkMode ? 'border-white/10' : 'border-gray-200'} flex flex-wrap gap-x-2 gap-y-1 text-xs`}>
                  <Link to="/privacy" className={`hover:underline ${theme.textMuted}`}>Privacy</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/consumer-health-privacy" className={`hover:underline ${theme.textMuted}`}>Consumer Health Privacy</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/terms" className={`hover:underline ${theme.textMuted}`}>Terms</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/copyright" className={`hover:underline ${theme.textMuted}`}>Copyright</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/advertising" className={`hover:underline ${theme.textMuted}`}>Advertising</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/ad-choices" className={`hover:underline ${theme.textMuted}`}>Ad Choices</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/cookies" className={`hover:underline ${theme.textMuted}`}>Cookies</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/appeals" className={`hover:underline ${theme.textMuted}`}>Appeals</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/accessibility" className={`hover:underline ${theme.textMuted}`}>Accessibility</Link>
                  <span className={theme.textMuted}>·</span>
                  <Link to="/more" className={`hover:underline ${theme.textMuted}`}>More</Link>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </motion.header>

      {/* Main Layout */}
      <div className="pt-16 flex max-w-7xl mx-auto">
        <DesktopLeftSidebar
          theme={theme}
          darkMode={darkMode}
          activeTab={activeTab}
          showFullScreenProfile={showFullScreenProfile}
          onProfileClick={() => setShowFullScreenProfile(true)}
          messages={messageUnread}
          notifications={notificationUnread}
          user={user}
          onEditProfile={() => setShowEditProfile(true)}
          onThemeToggle={() => updateSettings({ theme: darkMode ? 'light' : 'dark' })}
        />


        {/* Main Feed / Profile / Pages */}
        <main className={`flex-1 lg:ml-72 min-h-screen ${activeTab === 'messages' ? 'lg:mr-0' : 'lg:mr-80'}`}>
          <div className={`mx-auto px-4 py-6 ${activeTab === 'messages' ? 'w-full max-w-none' : 'max-w-2xl'}`}>
            {activeTab === 'profile' && !showFullScreenProfile && isGuestSession && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} overflow-hidden p-10 text-center`}
              >
                <div className="mx-auto mb-4 w-20 h-20 rounded-full flex items-center justify-center bg-white/10">
                  <User className="w-10 h-10 text-gray-400" />
                </div>
                <h1 className={`text-2xl font-bold ${theme.text} mb-2`}>Your profile</h1>
                <p className={`text-sm ${theme.textMuted} mb-6`}>
                  Sign in to see your avatar and profile — not other members&apos; photos.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link
                    to={authPathWithNext('/profile')}
                    className="px-6 py-2.5 rounded-xl font-semibold text-white text-sm"
                    style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                  >
                    Sign in
                  </Link>
                  <Link
                    to={authPathWithNext('/profile', 'register')}
                    className={`px-6 py-2.5 rounded-xl font-semibold text-sm border ${theme.border} ${theme.text}`}
                  >
                    Create account
                  </Link>
                </div>
              </motion.section>
            )}
            {activeTab === 'profile' && !showFullScreenProfile && !isGuestSession && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} overflow-hidden`}
              >
                {user.coverPhoto && (
                  <div className="h-24 w-full overflow-hidden">
                    <img src={blobDisplayUrl(user.coverPhoto)} alt="Cover" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex flex-col items-center text-center p-8">
                  <div className="p-[3px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full mb-4">
                    <div className={`p-[2px] ${darkMode ? 'bg-[#0a0a0f]' : 'bg-white'} rounded-full`}>
                      <ProfilePhotoUpload avatar={user.avatar} size="xl" showButton className="[&_button]:rounded-full [&_div]:rounded-full" />
                    </div>
                  </div>
                  <h1 className={`text-2xl font-bold ${theme.text} mb-1`}>{user.name}</h1>
                  <p className={`text-sm ${theme.textMuted} mb-2`}>@{user.username}</p>
                  {(user.bio || user.location) && (
                    <div className="mb-4 max-w-md">
                      {user.bio && <p className={`text-sm ${theme.text}`}>{user.bio}</p>}
                      {user.location && <p className={`text-xs ${theme.textMuted}`}>📍 {user.location}</p>}
                    </div>
                  )}
                  <div className="flex gap-6 mb-6">
                    <span className={theme.text}><strong>{user.followers?.toLocaleString()}</strong> followers</span>
                    <span className={theme.text}><strong>{user.following?.toLocaleString()}</strong> following</span>
                    <span className={theme.text}><strong>{user.posts}</strong> posts</span>
                  </div>
                  {profileShowcase?.showcase_enabled !== false && profileShowcase?.achievements?.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 mb-6">
                      {profileShowcase.achievements.map((a, i) => {
                        const cfg = ACHIEVEMENT_CONFIG[a.type] || { label: a.title || a.type, icon: '★', color: 'from-gray-500 to-gray-600' };
                        return (
                          <motion.div
                            key={i}
                            className={`px-3 py-1.5 rounded-full bg-gradient-to-r ${cfg.color} text-white text-sm font-semibold flex items-center gap-1.5`}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.05 }}
                          >
                            <span>{cfg.icon}</span>
                            <span>{a.title || cfg.label}</span>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                  <p className={`text-sm ${theme.textMuted} max-w-md mb-4`}>
                    Hover over your photo and click the camera to upload your own profile picture.
                  </p>
                  {profileShowcase?.pinned_posts?.length > 0 && (
                    <p className={`text-xs ${theme.textMuted}`}>
                      {profileShowcase.pinned_posts.length} pinned post{profileShowcase.pinned_posts.length !== 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              </motion.section>
            )}

            {activeTab === 'profile' && !showFullScreenProfile && !isGuestSession && profileShowcase?.pinned_posts?.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5 mt-6`}
              >
                <h2 className={`text-lg font-bold mb-4 flex items-center gap-2 ${theme.text}`}>
                  <Pin className="w-5 h-5" />
                  Pinned Posts
                </h2>
                <div className="space-y-4">
                  {posts
                    .filter((p) => profileShowcase.pinned_posts.includes(p.id))
                    .map((p, i) => (
                      <PostCard key={p.id} post={p} index={i} />
                    ))}
                </div>
              </motion.section>
            )}

            {(activeTab === 'messages' || activeTab === 'notifications') && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl border ${theme.border} p-5 ${activeTab === 'messages' ? 'min-h-[calc(100vh-8rem)] rounded-none' : 'rounded-3xl'}`}
              >
                <h1 className={`text-xl font-bold mb-4 ${theme.text}`}>
                  {activeTab === 'messages' ? 'Messages' : 'Notifications'}
                </h1>
                {activeTab === 'messages' && (
                  <div className={`grid gap-4 ${chatUsername ? 'lg:grid-cols-[320px_1fr]' : 'grid-cols-1'}`}>
                    <div className="space-y-3">
                      {dmThreadsLoading ? (
                        <p className={`py-6 text-center text-sm ${theme.textMuted}`}>Loading conversations…</p>
                      ) : dmThreads.length === 0 ? (
                        <p className={`py-6 text-center text-sm ${theme.textMuted}`}>
                          No messages yet. Open a profile and message someone — chats sync across devices.
                        </p>
                      ) : (
                        dmThreads.map((thread) => {
                          const rowClass = `flex items-center gap-4 py-3 px-4 rounded-2xl ${theme.hover} cursor-pointer ${
                            chatUsername === thread.username ? 'ring-1 ring-indigo-500/40' : ''
                          }`;
                          const rowBody = (
                            <>
                              <div className="relative">
                                <img
                                  src={blobDisplayUrl(thread.avatar) || '/kliq365_logo.png'}
                                  alt=""
                                  className="w-12 h-12 rounded-full object-cover"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`font-semibold ${theme.text}`}>{thread.user}</p>
                                <p className={`text-sm truncate ${theme.textMuted}`}>{thread.lastMessage}</p>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <span className={`text-xs ${theme.textMuted}`}>{formatMessageTime(thread.time)}</span>
                                {thread.unread > 0 && (
                                  <span className="min-w-[1.25rem] h-5 px-1 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
                                    {thread.unread}
                                  </span>
                                )}
                              </div>
                            </>
                          );
                          return (
                            <Link key={thread.id} to={`/messages/${thread.username}`} className={rowClass}>
                              {rowBody}
                            </Link>
                          );
                        })
                      )}
                    </div>
                    {chatUsername && (
                      <div className={`flex flex-col min-h-[28rem] rounded-2xl border ${theme.border} overflow-hidden`}>
                        <div className={`px-4 py-3 border-b ${theme.border} flex items-center gap-3`}>
                          <img
                            src={blobDisplayUrl(dmPeer?.avatar) || '/kliq365_logo.png'}
                            alt=""
                            className="w-10 h-10 rounded-full object-cover"
                          />
                          <div>
                            <p className={`font-semibold ${theme.text}`}>
                              {dmPeer?.name || `@${chatUsername}`}
                            </p>
                            <Link to={`/user/${chatUsername}`} className={`text-xs ${theme.textMuted} hover:underline`}>
                              View profile
                            </Link>
                          </div>
                        </div>
                        <div className={`flex-1 overflow-y-auto p-4 space-y-2 ${darkMode ? 'bg-black/20' : 'bg-gray-50'}`}>
                          {dmLoadingThread ? (
                            <p className={`text-sm text-center ${theme.textMuted}`}>Loading…</p>
                          ) : dmMessages.length === 0 ? (
                            <p className={`text-sm text-center ${theme.textMuted}`}>
                              Start the conversation with @{chatUsername}.
                            </p>
                          ) : (
                            dmMessages.map((m) => (
                              <div key={m.id} className={`flex ${m.fromSelf ? 'justify-end' : 'justify-start'}`}>
                                <div
                                  className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                                    m.fromSelf
                                      ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white'
                                      : darkMode
                                        ? 'bg-white/10 text-white'
                                        : 'bg-white border border-gray-200 text-gray-900'
                                  }`}
                                >
                                  <p>{m.text}</p>
                                  <p className={`text-[10px] mt-0.5 text-right ${m.fromSelf ? 'text-white/70' : theme.textMuted}`}>
                                    {formatMessageTime(m.created_at)}
                                  </p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                        <div className={`p-3 border-t ${theme.border}`}>
                          {dmSendError && <p className="text-xs text-red-400 mb-2">{dmSendError}</p>}
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={dmDraft}
                              onChange={(e) => setDmDraft(e.target.value)}
                              onKeyDown={async (e) => {
                                if (e.key !== 'Enter' || !dmDraft.trim() || dmSending) return;
                                const text = dmDraft.trim();
                                setDmSending(true);
                                setDmSendError('');
                                try {
                                  const { message } = await sendDirectMessage(chatUsername, text);
                                  setDmMessages((prev) => [...prev, message]);
                                  setDmDraft('');
                                  setDmThreads((prev) => {
                                    const rest = prev.filter((t) => t.username !== chatUsername);
                                    return [
                                      {
                                        id: `thread-${chatUsername}`,
                                        username: chatUsername,
                                        user: dmPeer?.name || chatUsername,
                                        avatar: dmPeer?.avatar || '',
                                        lastMessage: text,
                                        time: message.created_at,
                                        unread: 0,
                                      },
                                      ...rest,
                                    ];
                                  });
                                } catch (err) {
                                  setDmSendError(err?.message || 'Could not send.');
                                } finally {
                                  setDmSending(false);
                                }
                              }}
                              placeholder="Message..."
                              className={`flex-1 py-2 px-3 rounded-full text-sm outline-none ${
                                darkMode ? 'bg-white/5 text-white' : 'bg-gray-100 text-gray-900'
                              }`}
                            />
                            <button
                              type="button"
                              disabled={!dmDraft.trim() || dmSending}
                              onClick={async () => {
                                if (!dmDraft.trim() || dmSending) return;
                                const text = dmDraft.trim();
                                setDmSending(true);
                                setDmSendError('');
                                try {
                                  const { message } = await sendDirectMessage(chatUsername, text);
                                  setDmMessages((prev) => [...prev, message]);
                                  setDmDraft('');
                                  setDmThreads((prev) => {
                                    const rest = prev.filter((t) => t.username !== chatUsername);
                                    return [
                                      {
                                        id: `thread-${chatUsername}`,
                                        username: chatUsername,
                                        user: dmPeer?.name || chatUsername,
                                        avatar: dmPeer?.avatar || '',
                                        lastMessage: text,
                                        time: message.created_at,
                                        unread: 0,
                                      },
                                      ...rest,
                                    ];
                                  });
                                } catch (err) {
                                  setDmSendError(err?.message || 'Could not send.');
                                } finally {
                                  setDmSending(false);
                                }
                              }}
                              className="p-2 rounded-full bg-indigo-500 text-white disabled:opacity-40"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {activeTab === 'notifications' && (
                  <div className="space-y-3">
                    {storeNotifications.length === 0 ? (
                      <div className="py-8 text-center space-y-3">
                        <p className={`text-sm ${theme.textMuted}`}>
                          No notifications yet. Follow people and start conversations — activity will show up here.
                        </p>
                        <InviteFriendsButton username={user?.username} dark={darkMode} />
                      </div>
                    ) : storeNotifications.slice(0, 20).map((n, i) => (
                      <div key={n.id || i} className={`flex items-center gap-4 py-3 px-4 rounded-2xl ${theme.hover}`}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-indigo-500/20 text-lg`}>
                          {n.type === 'like' ? '❤️' : n.type === 'follow' ? '👤' : n.type === 'comment' ? '💬' : '🔔'}
                        </div>
                        <p className={`flex-1 text-sm ${theme.text}`}>
                          {n.text || n.message || 'New notification'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </motion.section>
            )}

            {activeTab === 'discover' && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5`}
              >
                <h1 className={`text-xl font-bold mb-2 ${theme.text}`}>Discover</h1>
                <h2 className={`text-sm font-semibold mb-3 ${theme.textMuted}`}>Search profiles and creators</h2>
                <div className="relative mb-4">
                  <Search className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 ${theme.textMuted}`} />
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
                    className={`w-full py-3 pl-12 pr-4 rounded-2xl ${darkMode ? 'bg-white/5' : 'bg-gray-100'} ${theme.text} placeholder:${theme.textMuted} outline-none`}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setShowSearchResults(false);
                      }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-white/10"
                    >
                      <X className={`w-4 h-4 ${theme.textMuted}`} />
                    </button>
                  )}
                </div>
                {/* Search Results in Discover */}
                {showSearchResults && searchResults.length > 0 && (
                  <div className={`mb-4 ${theme.bgCard} rounded-2xl border ${theme.border} p-4`}>
                    <div className={`text-sm font-semibold ${theme.text} mb-3`}>
                      Search Results ({searchResults.length})
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {searchResults.map((u) => (
                        <Link
                          key={u.id || u.username}
                          to={`/user/${u.username}`}
                          onClick={() => {
                            setSearchQuery('');
                            setShowSearchResults(false);
                          }}
                          className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/5 transition-colors"
                        >
                          <img
                            src={blobDisplayUrl(u.avatar) || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name || u.username)}&background=6366f1&color=fff`}
                            alt={u.name}
                            className="w-16 h-16 rounded-full object-cover"
                          />
                          <div className="text-center min-w-0 w-full">
                            <div className={`font-semibold text-sm ${theme.text} truncate`}>{u.name || u.username}</div>
                            <div className={`text-xs ${theme.textMuted} truncate`}>@{u.username}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                {/* MySpace-style content type tabs */}
                <div className={`flex gap-2 mb-4 overflow-x-auto scrollbar-hide pb-2 border-b ${theme.border}`}>
                  {['Featured', 'Artists', 'Live', 'Reels', 'Groups'].map((tab) => (
                    <button key={tab} className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${discoverTab === tab ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : theme.hover + ' ' + theme.textSecondary}`} onClick={() => setDiscoverTab(tab)}>
                      {tab}
                    </button>
                  ))}
                </div>
                {/* Genre pills - MySpace inspired */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {['Music', 'Art', 'Gaming', 'Pop', 'R&B', 'Hip-Hop', 'Electronic', 'Indie', 'Marketplace'].map((genre) => (
                    <button key={genre} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${discoverGenre === genre ? 'bg-indigo-500/30 text-indigo-400 border border-indigo-500/50' : theme.border + ' border ' + theme.textMuted}`} onClick={() => setDiscoverGenre(genre)}>
                      {genre}
                    </button>
                  ))}
                </div>
                {/* Featured hero - real registered users */}
                {discoverTab === 'Featured' && realUsers.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {realUsers.slice(0, 4).map((u, i) => (
                      <Link
                        key={u.id || `featured-${u.username}-${i}`}
                        to={`/user/${u.username}`}
                        className={`relative aspect-[4/3] rounded-2xl overflow-hidden group ${i === 0 ? 'md:col-span-2' : ''}`}
                        aria-label={`${u.name || u.username} (@${u.username}) — view profile`}
                      >
                        <img src={blobDisplayUrl(u.avatar || u.coverPhoto)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <p className="font-bold text-white text-lg">{u.name}</p>
                          <p className="text-white/80 text-sm">@{u.username}</p>
                          {u.verified && <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/80 text-white">Verified</span>}
                        </div>
                        {i === 0 && <span className="absolute top-3 left-3 px-3 py-1 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-indigo-500 to-purple-500">FEATURED</span>}
                      </Link>
                    ))}
                  </div>
                )}
                {/* Card grid - real users */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {realUsers.length === 0 ? (
                    <div className={`col-span-4 py-16 text-center ${theme.textMuted}`}>
                      <p className="text-lg font-semibold mb-2">No users yet</p>
                      <p className="text-sm">Be the first — invite friends to join KLIQ365!</p>
                    </div>
                  ) : realUsers.slice(0, 12).map((u, i) => {
                    const img = blobDisplayUrl(u.avatar || u.coverPhoto) || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name || u.username)}&background=6366f1&color=fff`;
                    return (
                      <Link
                        key={u.id || `user-${u.username}-${i}`}
                        to={`/user/${u.username}`}
                        className="relative aspect-square rounded-xl overflow-hidden cursor-pointer group"
                        aria-label={`${u.name || u.username} (@${u.username}) — view profile`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="font-semibold text-white text-sm truncate">{u.name}</p>
                          <p className="text-white/80 text-xs truncate">@{u.username}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </motion.section>
            )}

            {activeTab === 'reels' && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} overflow-hidden`}
              >
                <h1 className={`text-xl font-bold p-4 ${theme.text}`}>Reels</h1>
                <div className="grid grid-cols-3 gap-1 p-2">
                  {posts.slice(0, 6).map((p) => (
                    <div key={p.id} className="aspect-[9/16] relative rounded-lg overflow-hidden group cursor-pointer">
                      <img src={p.media?.[0]?.url} alt="" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                        <span className={`text-white text-sm font-semibold truncate`}>@{p.user?.username}</span>
                        <div className="flex items-center gap-2 text-white text-xs">
                          <Heart className="w-4 h-4" /><span>{p.likes?.toLocaleString()}</span>
                          <MessageCircle className="w-4 h-4" />
                        </div>
                      </div>
                      <Film className="absolute top-2 right-2 w-4 h-4 text-white" />
                    </div>
                  ))}
                </div>
              </motion.section>
            )}

            {activeTab === 'live' && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h1 className={`text-xl font-bold ${theme.text}`}>Live streams</h1>
                  <div className="flex items-center gap-3">
                    <Link to={`/live/room/${user?.username || 'my-stream'}`}>
                      <motion.button
                        className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Radio className="w-5 h-5" />
                        Go Live
                      </motion.button>
                    </Link>
                    <span className={`text-sm ${theme.textMuted}`}>{liveStreams.length} streams</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {liveStreams.map((stream) => (
                    <LiveStreamCard key={stream.id} stream={stream} navigate={navigate} />
                  ))}
                </div>
              </motion.section>
            )}

            {activeTab === 'marketplace' && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5`}
              >
                <h1 className={`text-xl font-bold mb-4 ${theme.text}`}>Marketplace</h1>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { title: 'Vintage Camera', price: '$120', img: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400' },
                    { title: 'Designer Watch', price: '$299', img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400' },
                    { title: 'Digital Art NFT', price: '0.5 ETH', img: 'https://images.unsplash.com/photo-1634017839464-5c339bbe3c86?w=400' },
                    { title: 'Wireless Headphones', price: '$89', img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400' },
                  ].map((item, i) => (
                    <div key={i} className={`rounded-2xl overflow-hidden ${theme.hover} cursor-pointer`}>
                      <div className="aspect-square relative">
                        <img src={item.img} alt="" className="w-full h-full object-cover" />
                        <span className={`absolute bottom-2 left-2 font-bold ${theme.text}`}>{item.price}</span>
                      </div>
                      <p className={`p-2 font-semibold text-sm ${theme.text}`}>{item.title}</p>
                    </div>
                  ))}
                </div>
              </motion.section>
            )}

            {activeTab === 'gaming' && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <h1 className={`text-xl font-bold ${theme.text}`}>Gaming</h1>
                <div className="space-y-4">
                  {liveStreams.filter(s => s.category === 'Gaming').map((stream) => (
                    <LiveStreamCard key={stream.id} stream={stream} navigate={navigate} />
                  ))}
                  <div className={`grid grid-cols-2 gap-3 ${theme.bgCard} rounded-2xl border ${theme.border} p-4`}>
                    <Link to="/games/chess">
                      <motion.div className={`flex items-center gap-3 p-3 rounded-xl ${theme.hover} cursor-pointer`} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center text-2xl">
                          ♔
                        </div>
                        <div>
                          <span className={`font-semibold block ${theme.text}`}>Chess</span>
                          <span className={`text-xs ${theme.textMuted}`}>vs Stockfish AI or friends • Record states</span>
                        </div>
                      </motion.div>
                    </Link>
                    {seedGames.filter((g) => g.name !== 'Chess').map((game) => (
                      <Link key={game.id} to="/games">
                        <motion.div className={`flex items-center gap-3 p-3 rounded-xl ${theme.hover} cursor-pointer`} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                            <Gamepad2 className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <span className={`font-semibold block ${theme.text}`}>{game.name}</span>
                            {game.description && <span className={`text-xs ${theme.textMuted}`}>{game.description}</span>}
                          </div>
                        </motion.div>
                      </Link>
                    ))}
                  </div>
                </div>
              </motion.section>
            )}

            {activeTab === 'groups' && (
              <GroupsSection
                theme={theme}
                darkMode={darkMode}
                groupsFilter={groupsFilter}
                setGroupsFilter={setGroupsFilter}
                allGroups={[...storeGroups.map((g) => ({ ...g, slug: g.slug || g.name?.toLowerCase().replace(/\s+/g, '-') })), ...seedGroups]}
                onCreateGroup={() => setShowCreateGroup(true)}
                navigate={navigate}
              />
            )}

            {activeTab === 'jobs' && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5`}
              >
                <h1 className={`text-xl font-bold mb-4 ${theme.text}`}>Jobs</h1>
                {seedJobListings.length > 0 ? (
                  <div className="space-y-4">
                    {seedJobListings.map((job) => (
                      <div key={job.id} className={`p-4 rounded-2xl ${theme.hover} cursor-pointer border ${theme.border}`}>
                        <p className={`font-bold ${theme.text}`}>{job.job_title}</p>
                        <p className={`text-sm ${theme.textMuted}`}>{job.company_name} · {job.job_type} · {job.city}, {job.state}</p>
                        {job.salary_min != null && <p className={`text-sm ${theme.text}`}>${job.salary_min?.toLocaleString()} - ${job.salary_max?.toLocaleString()}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`py-12 text-center ${theme.textMuted}`}>
                    <Briefcase className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>No job listings yet. Check back soon for opportunities.</p>
                  </div>
                )}
              </motion.section>
            )}

            {activeTab === 'events' && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5`}
              >
                <h1 className={`text-xl font-bold mb-4 ${theme.text}`}>Events</h1>
                <div className={`py-12 text-center ${theme.textMuted}`}>
                  <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Upcoming events and meetups from the KLIQ365 community.</p>
                  <p className="mt-2 text-sm">No events scheduled. Create one to bring people together.</p>
                  <motion.button onClick={() => setShowCreateEvent(true)} className="mt-4 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>Create Event</motion.button>
                </div>
              </motion.section>
            )}

            {activeTab === 'saved' && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5`}
              >
                <h1 className={`text-xl font-bold mb-4 ${theme.text}`}>Saved</h1>
                {savedPosts.size > 0 ? (
                  <div className="space-y-6">
                    {posts.filter((p) => savedPosts.has(p.id)).map((post, index) => (
                      <PostCard key={post.id} post={post} index={index} />
                    ))}
                  </div>
                ) : (
                  <div className={`py-12 text-center ${theme.textMuted}`}>
                    <Bookmark className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Posts and content you've saved will appear here.</p>
                    <p className="mt-4 text-sm">Save posts by clicking the bookmark icon on any post.</p>
                  </div>
                )}
              </motion.section>
            )}

            {(activeTab === 'home' || !['profile','messages','notifications','discover','reels','live','marketplace','gaming','groups','jobs','events','saved'].includes(activeTab)) && !viewUser && (
              <>
            <h1 className={`text-xl font-bold mb-4 ${theme.text}`}>Home — your feed</h1>
            {/* Stories Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-4 mb-6`}
              aria-labelledby="home-stories-heading"
            >
              <h2 id="home-stories-heading" className={`text-sm font-semibold mb-3 ${theme.text}`}>
                Stories
              </h2>
              <div className="flex gap-4 overflow-x-auto scrollbar-hide py-2">
                {stories.map((story) => (
                  <StoryCircle
                    key={story.id}
                    story={story}
                    onClick={(s) => {
                      if (!s.isOwn || s.hasStory) {
                        setActiveStory(s);
                        setShowStoryViewer(true);
                      }
                    }}
                  />
                ))}
              </div>
            </motion.section>

            {/* Session mode: Explore / Deep Focus / Create */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`flex flex-wrap items-center gap-2 mb-4 p-1 rounded-2xl ${darkMode ? 'bg-white/5' : 'bg-gray-100'} w-fit`}
            >
              {[
                { id: 'explore', label: 'Explore', desc: 'Full feed' },
                { id: 'deep', label: 'Deep Focus', desc: 'Following only' },
                { id: 'create', label: 'Create Only', desc: 'Light feed' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSessionMode?.(m.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    sessionMode === m.id
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/25'
                      : `${theme.textMuted} hover:${theme.textSecondary}`
                  }`}
                >
                  {m.label}
                </button>
              ))}
              {sessionMode === 'explore' && (
                <>
                  <span className="w-px h-6 bg-white/20 mx-1" aria-hidden />
                  {[
                    { id: 'recent', label: 'Recent', icon: Clock },
                    { id: 'following', label: 'Following', icon: Users },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setFeedMode(m.id)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        feedMode === m.id ? 'bg-white/15 text-white' : `${theme.textMuted} hover:${theme.textSecondary}`
                      }`}
                    >
                      <m.icon className="w-3.5 h-3.5" />
                      {m.label}
                    </button>
                  ))}
                </>
              )}
              <button
                onClick={() => setShowSessionStats(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ml-auto ${theme.textMuted} hover:${theme.textSecondary} transition-colors`}
                title="Time well spent"
              >
                <Clock className="w-3.5 h-3.5" />
                Session
              </button>
              <span className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center gap-1 self-center">
                <Shield className="w-3.5 h-3.5" />
                Ad-Free
              </span>
            </motion.div>

            {sessionMode !== 'explore' && (
              <p className={`text-sm ${theme.textMuted} mb-4`}>
                {sessionMode === 'deep' ? 'Showing only people you follow.' : 'Showing a short feed so you can focus on creating.'}
              </p>
            )}

            {/* Create Post Box */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-4 mb-6`}
              aria-labelledby="home-create-post-heading"
            >
              <h2 id="home-create-post-heading" className={`text-sm font-semibold mb-3 ${theme.text}`}>
                Create a post
              </h2>
              <div className="flex items-center gap-4">
                <div className="p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full">
                  <SessionAvatar
                    user={user}
                    alt="Your avatar"
                    className="w-12 h-12 rounded-full border-2 border-[#14141f]"
                  />
                </div>
                <button
                  onClick={() => requireAccount(() => setShowCreatePost(true))}
                  className={`flex-1 text-left px-5 py-3.5 rounded-2xl ${darkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-100 hover:bg-gray-200'} ${theme.textMuted} transition-colors`}
                >
                  What's on your mind?
                </button>
              </div>
              <div className={`flex items-center gap-2 mt-4 pt-4 border-t ${theme.border}`}>
                {[
                  {
                    icon: Video,
                    label: 'Live',
                    color: 'red',
                    onClick: () => requireAccount(() => navigate('/live')),
                  },
                  {
                    icon: Phone,
                    label: 'Call',
                    color: 'indigo',
                    onClick: () => requireAccount(() => navigate('/call/start')),
                  },
                  {
                    icon: Camera,
                    label: 'Photo',
                    color: 'emerald',
                    onClick: () => requireAccount(() => setShowCreatePost(true)),
                  },
                  {
                    icon: Music,
                    label: 'Audio',
                    color: 'amber',
                    onClick: () => requireAccount(() => navigate('/studio/music')),
                  },
                ].map((item, idx) => (
                  <motion.button
                    key={idx}
                    onClick={item.onClick}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl ${theme.hover} transition-colors`}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <div className={`p-1.5 rounded-lg bg-${item.color}-500/20`}>
                      <item.icon className={`w-4 h-4 text-${item.color}-400`} />
                    </div>
                    <span className={`text-sm font-medium ${theme.textSecondary}`}>{item.label}</span>
                  </motion.button>
                ))}
              </div>
            </motion.section>

            {!isGuestSession && (
              <PeopleYouMayKnow
                people={realUsers}
                followingUsernames={followingUsernames}
                currentUsername={user?.username}
                onFollow={(un) => followUser?.(un)}
                onUnfollow={(un) => unfollowUser?.(un)}
                theme={theme}
                darkMode={darkMode}
              />
            )}

            {/* Live Streams — only when real streams exist */}
            {liveStreams.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="p-2 rounded-xl bg-gradient-to-r from-red-500 to-pink-500">
                      <Radio className="w-5 h-5 text-white" />
                    </div>
                    <div className="absolute inset-0 bg-red-500 rounded-xl animate-ping opacity-30" />
                  </div>
                  <div>
                    <h2 className={`font-bold ${theme.text}`}>Live Now</h2>
                    <p className={`text-sm ${theme.textMuted}`}>{liveStreams.length} streamers are live</p>
                  </div>
                </div>
                <Link to="/live" className="text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1">
                  See All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
                {liveStreams.map((stream) => (
                  <LiveStreamCard key={stream.id} stream={stream} navigate={navigate} />
                ))}
              </div>
            </motion.section>
            )}

            {/* Feed Posts — windowed + cursor pagination */}
            <section className="space-y-6" aria-labelledby="home-feed-heading">
              <h2 id="home-feed-heading" className={`text-lg font-bold mb-2 ${theme.text}`}>
                Feed
              </h2>
              {posts.length === 0 ? (
                <div className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-10 text-center space-y-4`}>
                  <h3 className={`text-lg font-bold ${theme.text}`}>Your feed is waiting</h3>
                  <p className={`text-sm max-w-sm mx-auto ${theme.textMuted}`}>
                    Follow people, invite friends, or create the first post — that&apos;s how home fills up in seconds.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => requireAccount(() => setShowCreatePost(true))}
                      className="px-5 py-2.5 rounded-xl font-semibold text-white"
                      style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                    >
                      Create post
                    </button>
                    <InviteFriendsButton username={user?.username} dark={darkMode} />
                    <Link to="/discover" className={`px-5 py-2.5 rounded-xl text-sm font-semibold no-underline ${darkMode ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-900'}`}>
                      Find people
                    </Link>
                  </div>
                </div>
              ) : (
              <VirtualizedFeed
                items={posts}
                className="space-y-6"
                hasMore={feedHasMore}
                loadingMore={feedLoadingMore}
                onEndReached={() => {
                  if (feedHasMore && !feedLoadingMore) loadMoreRemotePosts?.();
                }}
                renderItem={(post, index) => <PostCard post={post} index={index} />}
              />
              )}
            </section>

            {/* Load More */}
            {(feedHasMore || posts.length > 0) && (
            <div className="flex justify-center py-8">
              <motion.button
                type="button"
                disabled={!feedHasMore || feedLoadingMore}
                onClick={() => loadMoreRemotePosts?.()}
                className={`px-8 py-3 rounded-2xl ${darkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-100 hover:bg-gray-200'} ${theme.text} font-semibold transition-colors flex items-center gap-2 disabled:opacity-50`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span>{feedLoadingMore ? 'Loading…' : feedHasMore ? 'Load More' : 'You are all caught up'}</span>
                <ChevronRight className="w-5 h-5" />
              </motion.button>
            </div>
            )}
              </>
            )}
          </div>
        </main>

        {/* Right Sidebar - Desktop (hidden when Messages is full screen) */}
        <aside className={`hidden w-80 fixed right-0 top-16 h-[calc(100vh-4rem)] px-4 pt-4 pb-8 overflow-y-auto overscroll-contain scrollbar-thin ${activeTab === 'messages' ? 'lg:hidden' : 'lg:block'} ${darkMode ? 'border-l border-white/5' : 'border-l border-gray-200'}`}>
          {/* Trending Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5 mb-4`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-400" />
                <h2 className={`font-bold ${theme.text}`}>Trending Now</h2>
              </div>
              <button className={`text-sm ${theme.textMuted} hover:text-indigo-400 transition-colors`}>See All</button>
            </div>
            <div className="space-y-3">
              {trending.length === 0 ? (
                <p className={`text-sm text-center py-3 ${theme.textMuted}`}>No trending topics yet. Start posting!</p>
              ) : trending.map((item, idx) => (
                <motion.div
                  key={idx}
                  className={`flex items-center justify-between py-2 px-3 rounded-xl ${theme.hover} cursor-pointer transition-colors`}
                  whileHover={{ scale: 1.02 }}
                >
                  <div>
                    <p className={`font-semibold text-sm ${theme.text}`}>{item.tag}</p>
                    <p className={`text-xs ${theme.textMuted}`}>{item.posts} posts · {item.change}</p>
                  </div>
                  <TrendingUp className={`w-4 h-4 ${
                    idx === 0 ? 'text-emerald-400' :
                    idx === 1 ? 'text-blue-400' :
                    idx === 2 ? 'text-purple-400' : 'text-amber-400'
                  }`} />
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Suggestions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5 mb-4`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`font-bold ${theme.text}`}>Suggested for You</h3>
              <button className={`text-sm ${theme.textMuted} hover:text-indigo-400 transition-colors`}>See All</button>
            </div>
            <div className="space-y-1">
              {suggestions.length === 0 ? (
                <div className="text-center py-3 space-y-3">
                  <p className={`text-sm ${theme.textMuted}`}>Invite friends to grow your network.</p>
                  <InviteFriendsButton username={user?.username} dark={darkMode} className="w-full" />
                </div>
              ) : suggestions.map((u) => {
                  const isFollowing = u.username
                    ? followingUsernames.includes((u.username || '').toLowerCase())
                    : false;
                  return (
                    <div key={u.id} className="flex items-center justify-between py-3 group">
                      {u.username ? (
                        <Link to={`/user/${u.username}`} className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="relative">
                            <img src={suggestionAvatarSrc(u)} alt={u.name} className="w-11 h-11 rounded-full object-cover" />
                            {u.verified && (
                              <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className={`font-semibold text-sm ${theme.text}`}>{u.name}</p>
                            <p className={`text-xs ${theme.textMuted}`}>{u.mutuals} mutual friends</p>
                          </div>
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="relative">
                            <img src={suggestionAvatarSrc(u)} alt={u.name} className="w-11 h-11 rounded-full object-cover" />
                            {u.verified && (
                              <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className={`font-semibold text-sm ${theme.text}`}>{u.name}</p>
                            <p className={`text-xs ${theme.textMuted}`}>{u.mutuals} mutual friends</p>
                          </div>
                        </div>
                      )}
                      {u.username && (
                        <motion.button
                          onClick={() => {
                            if (followingUsernames.includes((u.username || '').toLowerCase())) {
                              unfollowUser(u.username);
                            } else {
                              followUser(u.username);
                              navigate(`/user/${encodeURIComponent(u.username)}`);
                            }
                          }}
                          className={`px-4 py-1.5 text-xs font-semibold rounded-lg hover:shadow-lg hover:shadow-indigo-500/30 transition-all ${
                            isFollowing
                              ? 'bg-gray-700 text-gray-100'
                              : 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white'
                          }`}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {isFollowing ? 'Following' : 'Follow'}
                        </motion.button>
                      )}
                    </div>
                  );
                })}
            </div>
          </motion.div>
        </aside>
      </div>

      {/* Story Viewer Modal */}
      <AnimatePresence mode="wait">
        {showStoryViewer && activeStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex flex-col"
          >
            <div className={`absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-6 py-4 border-b backdrop-blur-xl ${theme.border}`} style={{ background: darkMode ? 'rgba(10,10,15,0.95)' : 'rgba(248,250,252,0.95)' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-indigo-500/50">
                  <img src={blobDisplayUrl(activeStory.avatar)} alt="" className="w-full h-full object-cover" />
                </div>
                <div>
                  <span className={`font-semibold ${theme.text}`}>@{activeStory.username}</span>
                  {activeStory.isLive && (
                    <span className="ml-2 px-2 py-0.5 rounded text-xs font-bold bg-red-500 text-white uppercase">Live</span>
                  )}
                </div>
              </div>
              <motion.button
                onClick={() => { setShowStoryViewer(false); setActiveStory(null); }}
                className={`p-3 rounded-full ${theme.hover}`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <X className={`w-6 h-6 ${theme.textSecondary}`} />
              </motion.button>
            </div>
            <div
              className={`flex-1 flex items-center justify-center p-8 ${theme.bg}`}
              onClick={() => { setShowStoryViewer(false); setActiveStory(null); }}
            >
              <div className="max-w-md aspect-[9/16] rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl cursor-pointer hover:scale-[1.01] transition-transform">
                <img src={blobDisplayUrl(activeStory.avatar)} alt={`${activeStory.username}'s story`} className="w-full h-full object-cover" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Post Modal */}
      {showCreatePost && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => { setShowCreatePost(false); setCreatePostContent(''); }}
        >
          <div
            className={`${theme.bgCard} rounded-2xl w-full max-w-lg p-6 m-4 border ${theme.border}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className={`text-xl font-bold ${theme.text}`}>Create Post</h2>
              <button onClick={() => { setShowCreatePost(false); setCreatePostContent(''); }} className={`p-2 rounded-full ${theme.hover}`}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-start gap-3 mb-4">
              <div className="p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full">
                <SessionAvatar user={user} alt="" className="w-12 h-12 rounded-full border-2 border-[#14141f]" />
              </div>
              <textarea
                placeholder="What's on your mind?"
                value={createPostContent}
                onChange={(e) => setCreatePostContent(e.target.value)}
                className={`flex-1 p-3 rounded-xl resize-none h-32 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode ? 'bg-white/5 text-white placeholder-gray-400' : 'bg-gray-100 text-gray-900 placeholder-gray-500'}`}
              />
            </div>
            <motion.button
              onClick={() => {
                if (createPostContent.trim()) {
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
                  else addPost(payload);
                  incrementPostsCreatedThisSession?.();
                  setCreatePostContent('');
                  setShowCreatePost(false);
                }
              }}
              disabled={!createPostContent.trim()}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl font-semibold"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              Post
            </motion.button>
          </div>
        </div>
      )}

      {/* Session stats drawer - Time well spent */}
      <AnimatePresence>
        {showSessionStats && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowSessionStats(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`${theme.bgCard} rounded-2xl w-full max-w-sm p-6 border ${theme.border} shadow-2xl`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-lg font-bold ${theme.text}`}>Time well spent</h2>
                <button onClick={() => setShowSessionStats(false)} className={`p-2 rounded-full ${theme.hover}`}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              {(() => {
                const mb = sessionStats.minutesByMode || { explore: 0, deep: 0, create: 0 };
                const currentMin = (Date.now() - (sessionStats.startedAt || Date.now())) / 60000;
                const mode = settings.sessionMode || sessionStats.mode || 'explore';
                const exploreMin = (mb.explore || 0) + (mode === 'explore' ? currentMin : 0);
                const deepMin = (mb.deep || 0) + (mode === 'deep' ? currentMin : 0);
                const createMin = (mb.create || 0) + (mode === 'create' ? currentMin : 0);
                const totalMin = exploreMin + deepMin + createMin;
                const postsCount = sessionStats.postsCreatedThisSession || 0;
                return (
                  <div className={`space-y-3 text-sm ${theme.textSecondary}`}>
                    <div className="flex justify-between">
                      <span>Explore</span>
                      <span className={theme.text}>{Math.round(exploreMin)} min</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Deep Focus</span>
                      <span className={theme.text}>{Math.round(deepMin)} min</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Create Only</span>
                      <span className={theme.text}>{Math.round(createMin)} min</span>
                    </div>
                    <div className={`pt-3 border-t ${theme.border} flex justify-between font-medium ${theme.text}`}>
                      <span>Total this session</span>
                      <span>{Math.round(totalMin)} min · {postsCount} post{postsCount !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Group Modal */}
      <CreateGroupModal
        show={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
        theme={theme}
        addGroup={addGroup}
        user={user}
        navigate={navigate}
      />

      {/* Create Event Modal */}
      {showCreateEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowCreateEvent(false)}>
          <div className={`${theme.bgCard} rounded-2xl w-full max-w-md p-6 m-4 border ${theme.border}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={`text-xl font-bold ${theme.text}`}>Create Event</h2>
              <button onClick={() => setShowCreateEvent(false)} className={`p-2 rounded-full ${theme.hover}`}><X className="w-5 h-5" /></button>
            </div>
            <p className={`text-sm ${theme.textMuted} mb-4`}>Events let you organize meetups and gatherings. Full event creation will be wired to the backend soon.</p>
            <motion.button onClick={() => setShowCreateEvent(false)} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>Got it</motion.button>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        open={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        user={user}
        updateUser={updateUser}
        theme={theme}
        darkMode={darkMode}
      />

      {/* User Profile (other users) */}
      <AnimatePresence mode="wait">
        {viewUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex flex-col"
          >
            <div className={`flex-1 overflow-y-auto ${theme.bg}`}>
              <div className={`sticky top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-4 border-b backdrop-blur-xl ${theme.border}`} style={{ background: darkMode ? 'rgba(10,10,15,0.9)' : 'rgba(248,250,252,0.95)' }}>
                <motion.button
                  onClick={() => navigate(-1)}
                  className={`p-2 rounded-full ${theme.hover}`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <ChevronLeft className="w-6 h-6" />
                </motion.button>
                <p className={`text-lg font-bold ${theme.text} m-0`}>Profile</p>
                <div className="w-10" />
              </div>
              <div className="max-w-2xl mx-auto px-4 py-8">
                <motion.section
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-8 md:p-12`}
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="p-[3px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full mb-6">
                      <div className={`p-[2px] ${darkMode ? 'bg-[#0a0a0f]' : 'bg-white'} rounded-full`}>
                        <img src={blobDisplayUrl(viewUser.avatar)} alt="" className="w-40 h-40 rounded-full object-cover" />
                      </div>
                    </div>
                    <h1 className={`text-3xl font-bold ${theme.text} mb-2`}>{viewUser.displayName || viewUser.name}</h1>
                    <p className={`text-base ${theme.textMuted} mb-2`}>@{viewUser.username}</p>
                    {viewUser.bio ? (
                      <p className={`text-sm ${theme.textSecondary} mb-6 max-w-md mx-auto`}>{viewUser.bio}</p>
                    ) : (
                      <div className="mb-6" />
                    )}
                    <div className="flex gap-8 mb-8">
                      <span className={theme.text}><strong>{(viewUser.followers ?? 0).toLocaleString()}</strong> followers</span>
                      <span className={theme.text}><strong>{(viewUser.following ?? 0).toLocaleString()}</strong> following</span>
                      <span className={theme.text}><strong>{(viewUser.posts ?? 0).toLocaleString()}</strong> posts</span>
                    </div>
                    {viewUser.username && !isOwnProfileRoute && (
                      <motion.button
                        onClick={() => {
                          if (isFollowingViewUser) {
                            unfollowUser(viewUser.username);
                          } else {
                            followUser(viewUser.username);
                          }
                        }}
                        className={`px-8 py-2.5 rounded-xl font-semibold ${
                          isFollowingViewUser
                            ? 'bg-gray-700 text-gray-100'
                            : 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white'
                        }`}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        {isFollowingViewUser ? 'Following' : 'Follow'}
                      </motion.button>
                    )}
                    {viewUser.username && isOwnProfileRoute && (
                      <div className="flex flex-wrap gap-3 justify-center">
                        <Link
                          to="/profile"
                          className="px-8 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white"
                        >
                          Edit profile
                        </Link>
                      </div>
                    )}
                  </div>
                </motion.section>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* /user/:username — loading or not found (API/IndexedDB miss) */}
      <AnimatePresence mode="wait">
        {viewUserUsername && !viewUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex flex-col"
          >
            <div className={`flex-1 overflow-y-auto ${theme.bg}`}>
              <div className={`sticky top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-4 border-b backdrop-blur-xl ${theme.border}`} style={{ background: darkMode ? 'rgba(10,10,15,0.9)' : 'rgba(248,250,252,0.95)' }}>
                <motion.button
                  onClick={() => navigate(-1)}
                  className={`p-2 rounded-full ${theme.hover}`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <ChevronLeft className="w-6 h-6" />
                </motion.button>
                <p className={`text-lg font-bold ${theme.text} m-0`}>Profile</p>
                <div className="w-10" />
              </div>
              <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center">
                {!profileRouteResolved || profileRouteLoading ? (
                  <>
                    <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    <p className={`mt-4 ${theme.textMuted}`}>Loading profile…</p>
                  </>
                ) : (
                  <>
                    <p className={theme.textMuted}>User not found</p>
                    <motion.button
                      onClick={() => navigate('/')}
                      className="mt-6 px-6 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      Back to home
                    </motion.button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Screen Profile */}
      <AnimatePresence mode="wait">
        {showFullScreenProfile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex flex-col"
          >
            <div className={`flex-1 overflow-y-auto ${theme.bg}`}>
              <div className={`sticky top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-4 border-b backdrop-blur-xl ${theme.border}`} style={{ background: darkMode ? 'rgba(10,10,15,0.9)' : 'rgba(248,250,252,0.95)' }}>
                <p className={`text-lg font-bold ${theme.text} m-0`}>Profile</p>
                <motion.button
                  onClick={() => { setShowFullScreenProfile(false); navigate('/'); }}
                  className={`p-3 rounded-full ${theme.hover}`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="w-6 h-6" />
                </motion.button>
              </div>
              <div className="max-w-2xl mx-auto px-4 py-8">
                {isGuestSession ? (
                  <motion.section
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} overflow-hidden p-10 text-center`}
                  >
                    <div className="mx-auto mb-4 w-20 h-20 rounded-full flex items-center justify-center bg-white/10">
                      <User className="w-10 h-10 text-gray-400" />
                    </div>
                    <h1 className={`text-2xl font-bold ${theme.text} mb-2`}>Your profile</h1>
                    <p className={`text-sm ${theme.textMuted} mb-6`}>
                      Sign in to manage your avatar and profile.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <Link
                        to={authPathWithNext('/profile')}
                        className="px-6 py-2.5 rounded-xl font-semibold text-white text-sm"
                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                      >
                        Sign in
                      </Link>
                      <Link
                        to={authPathWithNext('/profile', 'register')}
                        className={`px-6 py-2.5 rounded-xl font-semibold text-sm border ${theme.border} ${theme.text}`}
                      >
                        Create account
                      </Link>
                    </div>
                  </motion.section>
                ) : (
                <>
                <motion.section
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} overflow-hidden`}
                >
                  {user.coverPhoto && (
                    <div className="h-32 sm:h-40 w-full overflow-hidden">
                      <img src={blobDisplayUrl(user.coverPhoto)} alt="Cover" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex flex-col items-center text-center p-8 md:p-12">
                    <div className="p-[3px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full mb-6">
                      <div className={`p-[2px] ${darkMode ? 'bg-[#0a0a0f]' : 'bg-white'} rounded-full`}>
                        <ProfilePhotoUpload avatar={user.avatar} size="xl" showButton className="[&_button]:rounded-full [&_div]:rounded-full" />
                      </div>
                    </div>
                    <h1 className={`text-3xl font-bold ${theme.text} mb-2`}>{user.name}</h1>
                    <p className={`text-base ${theme.textMuted} mb-4`}>@{user.username}</p>
                    {(user.bio || user.location || user.website) && (
                      <div className="flex flex-col gap-1 mb-6 max-w-md">
                        {user.bio && <p className={`text-sm ${theme.text}`}>{user.bio}</p>}
                        {user.location && <p className={`text-sm ${theme.textMuted}`}>📍 {user.location}</p>}
                        {user.website && (
                          <a href={user.website.startsWith('http') ? user.website : `https://${user.website}`} target="_blank" rel="noopener noreferrer" className={`text-sm text-indigo-400 hover:underline truncate`}>
                            {user.website.replace(/^https?:\/\//, '')}
                          </a>
                        )}
                      </div>
                    )}
                    <div className="flex gap-8 mb-8">
                      <span className={theme.text}><strong>{user.followers?.toLocaleString()}</strong> followers</span>
                      <span className={theme.text}><strong>{user.following?.toLocaleString()}</strong> following</span>
                      <span className={theme.text}><strong>{user.posts}</strong> posts</span>
                    </div>
                    {profileShowcase?.showcase_enabled !== false && profileShowcase?.achievements?.length > 0 && (
                      <div className="flex flex-wrap justify-center gap-2 mb-6">
                        {profileShowcase.achievements.map((a, i) => {
                          const cfg = ACHIEVEMENT_CONFIG[a.type] || { label: a.title || a.type, icon: '★', color: 'from-gray-500 to-gray-600' };
                          return (
                            <motion.div
                              key={i}
                              className={`px-3 py-1.5 rounded-full bg-gradient-to-r ${cfg.color} text-white text-sm font-semibold flex items-center gap-1.5`}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: i * 0.05 }}
                            >
                              <span>{cfg.icon}</span>
                              <span>{a.title || cfg.label}</span>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                    <p className={`text-sm ${theme.textMuted} max-w-md mb-6`}>
                      Hover over your photo and click the camera to upload your own profile picture.
                    </p>
                    {profileShowcase?.pinned_posts?.length > 0 && (
                      <p className={`text-xs ${theme.textMuted} mb-4`}>
                        {profileShowcase.pinned_posts.length} pinned post{profileShowcase.pinned_posts.length !== 1 ? 's' : ''}
                      </p>
                    )}
                    <div className="flex gap-3">
                      <motion.button
                        onClick={() => setShowEditProfile(true)}
                        className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        Edit Profile
                      </motion.button>
                      <motion.button
                        className={`px-6 py-2.5 rounded-xl border ${theme.border} ${theme.text} font-semibold`}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        Share Profile
                      </motion.button>
                    </div>
                  </div>
                </motion.section>
                {profileShowcase?.pinned_posts?.length > 0 && (
                  <motion.section
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5 mt-6`}
                  >
                    <h2 className={`text-lg font-bold mb-4 flex items-center gap-2 ${theme.text}`}>
                      <Pin className="w-5 h-5" />
                      Pinned Posts
                    </h2>
                    <div className="space-y-4">
                      {posts
                        .filter((p) => profileShowcase.pinned_posts.includes(p.id))
                        .map((p, i) => (
                          <PostCard key={p.id} post={p} index={i} />
                        ))}
                    </div>
                  </motion.section>
                )}
                </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Post Modal */}
      <AnimatePresence mode="wait">
        {fullscreenPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setFullscreenPost(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-6xl w-full h-full max-h-[90vh] rounded-3xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {fullscreenPost.media?.[0]?.url ? (
                <img src={fullscreenPost.media[0].url} alt="" className="w-full h-full object-contain" />
              ) : (
                <div className={`w-full h-full flex items-center justify-center ${theme.text}`}>{fullscreenPost.content}</div>
              )}
              <button onClick={() => setFullscreenPost(null)} className="absolute top-4 right-4 p-3 bg-black/50 backdrop-blur-md rounded-full hover:bg-black/70 transition-colors">
                <X className="w-6 h-6 text-white" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DesktopApp;