import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Home, Search, PlusSquare,
  Film, User, Bell, Settings, Zap, TrendingUp, Play, Users, ShoppingBag, Gamepad2,
  Radio, Video, ChevronRight, Sparkles, Crown, Gift, Music, Camera, Mic, X, Check,
  Star, Globe, Moon, Sun, Menu, Flame, Diamond, Shield, Share2, Eye, ThumbsUp,
  MessageSquare, ArrowUp, ArrowDown, Volume2, VolumeX, Maximize2, Minimize2
} from 'lucide-react';
import { useSyncStore } from '../store/syncStore';

const DesktopApp = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [darkMode, setDarkMode] = useState(true);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [activeStory, setActiveStory] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [savedPosts, setSavedPosts] = useState(new Set());
  const [notifications, setNotifications] = useState(7);
  const [messages, setMessages] = useState(3);
  const [showLiveModal, setShowLiveModal] = useState(false);
  const [fullscreenPost, setFullscreenPost] = useState(null);
  
  const user = useSyncStore((state) => state.user);
  const addPost = useSyncStore((state) => state.addPost);
  const updatePost = useSyncStore((state) => state.updatePost);

  // Enhanced mock data with more variety
  const stories = [
    { id: 1, username: 'Your Story', avatar: user.avatar, hasStory: false, isOwn: true },
    { id: 2, username: 'sarah_creates', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', hasStory: true, isLive: true, viewers: 1240 },
    { id: 3, username: 'tech_maven', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', hasStory: true },
    { id: 4, username: 'wanderlust', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', hasStory: true },
    { id: 5, username: 'foodie_life', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', hasStory: true },
    { id: 6, username: 'artbyella', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', hasStory: true },
    { id: 7, username: 'fitness_guru', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', hasStory: true },
    { id: 8, username: 'music_vibes', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', hasStory: true },
  ];

  const posts = [
    {
      id: 1,
      user: { name: 'Sarah Mitchell', username: 'sarah_creates', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', verified: true, badge: 'creator' },
      content: 'Just launched my new digital art collection! 🎨✨ The future of creativity is here. What do you think? #DigitalArt #NFT #KLIQ365',
      media: [{ type: 'image', url: 'https://images.unsplash.com/photo-1634017839464-5c339bbe3c86?w=800' }],
      likes: 12847,
      comments: 892,
      shares: 234,
      views: 45230,
      timestamp: '2h ago',
      hasGift: true,
      location: 'Los Angeles, CA'
    },
    {
      id: 2,
      user: { name: 'Tech World', username: 'tech_maven', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', verified: true, badge: 'tech' },
      content: 'The new AI features on KLIQ365 are absolutely mind-blowing! 🤖🚀 Just tested the video enhancement tool. Game changer.',
      media: [{ type: 'video', url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800', thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800' }],
      likes: 45231,
      comments: 2341,
      shares: 1892,
      views: 125000,
      timestamp: '4h ago',
      location: 'San Francisco, CA'
    },
    {
      id: 3,
      user: { name: 'Travel Dreams', username: 'wanderlust', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', verified: false },
      content: 'Sunset in Santorini hits different 🌅 Who else is planning their summer escape?',
      media: [
        { type: 'image', url: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=800' },
        { type: 'image', url: 'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800' }
      ],
      likes: 8934,
      comments: 567,
      shares: 123,
      views: 23400,
      timestamp: '6h ago',
      location: 'Santorini, Greece'
    }
  ];

  const liveStreams = [
    { id: 1, user: 'gaming_pro', title: '🔴 LIVE: Epic Battle Royale!', viewers: 15420, avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150', category: 'Gaming', thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600' },
    { id: 2, user: 'music_session', title: '🎸 Acoustic Vibes', viewers: 8234, avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', category: 'Music', thumbnail: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600' },
    { id: 3, user: 'cooking_master', title: '👨‍🍳 Italian Cuisine Night', viewers: 4521, avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', category: 'Food', thumbnail: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600' },
  ];

  const trending = [
    { tag: '#KLIQ365Launch', posts: '2.4M', trend: 'up', change: '+12%' },
    { tag: '#AIArt', posts: '1.8M', trend: 'up', change: '+8%' },
    { tag: '#TechTrends2026', posts: '1.2M', trend: 'up', change: '+5%' },
    { tag: '#DigitalCreators', posts: '980K', trend: 'up', change: '+3%' },
  ];

  const suggestions = [
    { id: 1, name: 'Emma Watson', username: 'emmawatson', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', verified: true, mutuals: 12 },
    { id: 2, name: 'Tech Daily', username: 'techdaily', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', verified: true, mutuals: 8 },
    { id: 3, name: 'Fitness Pro', username: 'fitnesspro', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', verified: false, mutuals: 5 },
  ];

  const toggleLike = (postId) => {
    const newLiked = new Set(likedPosts);
    if (newLiked.has(postId)) {
      newLiked.delete(postId);
      updatePost(postId, { likes: posts.find(p => p.id === postId).likes - 1 });
    } else {
      newLiked.add(postId);
      updatePost(postId, { likes: posts.find(p => p.id === postId).likes + 1 });
    }
    setLikedPosts(newLiked);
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
  const StoryCircle = ({ story, onClick }) => (
    <motion.div
      className="flex flex-col items-center gap-2 cursor-pointer group"
      onClick={() => onClick(story)}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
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
              src={story.avatar} 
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
      <span className={`text-xs font-medium truncate max-w-[72px] ${story.isOwn ? theme.textSecondary : theme.text}`}>
        {story.isOwn ? 'Add Story' : story.username}
      </span>
    </motion.div>
  );

  // Enhanced Post Card Component
  const PostCard = ({ post, index }) => {
    const [showComments, setShowComments] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const isLiked = likedPosts.has(post.id);
    const isSaved = savedPosts.has(post.id);

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 }}
        className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} overflow-hidden hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300`}
      >
        {/* Post Header */}
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full">
                <img 
                  src={post.user.avatar} 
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
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    post.user.badge === 'creator' 
                      ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-400'
                      : 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-cyan-400'
                  }`}>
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
          <button className={`p-2 rounded-full ${theme.hover} transition-colors`}>
            <MoreHorizontal className={`w-5 h-5 ${theme.textSecondary}`} />
          </button>
        </div>

        {/* Post Content */}
        <div className="px-4 pb-3">
          <p className={`${theme.text} text-[15px] leading-relaxed`}>{post.content}</p>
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
                className={`p-2.5 rounded-full ${theme.hover} transition-colors`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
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
                {(isLiked ? post.likes + 1 : post.likes).toLocaleString()} likes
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
              View all {post.comments.toLocaleString()} comments
            </button>
          </div>
        </div>
      </motion.div>
    );
  };

  // Live Stream Card
  const LiveStreamCard = ({ stream }) => (
    <motion.div
      className="relative min-w-[320px] h-48 rounded-2xl overflow-hidden cursor-pointer group"
      onClick={() => setShowLiveModal(true)}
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

      {/* Stream Info */}
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img src={stream.avatar} alt="" className="w-10 h-10 rounded-full border-2 border-white/30" />
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-[#14141f]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold truncate">{stream.title}</p>
            <p className="text-white/70 text-sm">@{stream.user}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className={`min-h-screen ${theme.bg} transition-colors duration-300`}>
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
          <div className="flex items-center gap-3">
            <div className="relative">
              <img 
                src="/kliq365_logo.png" 
                alt="Kliq365 Logo" 
                className="w-10 h-10 rounded-xl object-contain shadow-lg shadow-indigo-500/30"
              />
              <div className="absolute -inset-1 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-xl opacity-30 blur-lg animate-pulse" />
            </div>
            <span className={`text-2xl font-black tracking-tight ${theme.text} hidden sm:block`}>
              KLIQ<span className="text-gradient">365</span>
            </span>
          </div>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-xl mx-8">
            <div className="relative w-full group">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl opacity-0 group-focus-within:opacity-100 blur transition-opacity" />
              <div className={`relative flex items-center ${darkMode ? 'bg-white/5' : 'bg-gray-100'} rounded-2xl border ${theme.border} focus-within:border-indigo-500/50 transition-all`}>
                <Search className={`w-5 h-5 ${theme.textMuted} ml-4`} />
                <input
                  type="text"
                  placeholder="Search KLIQ365..."
                  className={`w-full py-3 px-3 bg-transparent ${theme.text} placeholder:${theme.textMuted} focus:outline-none`}
                />
                <div className="hidden lg:flex items-center gap-1 px-3 py-1.5 mr-2 rounded-lg bg-white/5 border border-white/10">
                  <span className="text-xs text-gray-400">⌘</span>
                  <span className="text-xs text-gray-400">K</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <motion.button
              onClick={() => setShowCreatePost(true)}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-indigo-500/30 transition-all"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <PlusSquare className="w-5 h-5" />
              <span>Create</span>
            </motion.button>
            
            <motion.button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-3 rounded-xl ${theme.hover} transition-colors`}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-500" />}
            </motion.button>

            <motion.button
              className={`relative p-3 rounded-xl ${theme.hover} transition-colors`}
              onClick={() => setShowMessages(!showMessages)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <MessageCircle className={`w-5 h-5 ${theme.textSecondary}`} />
              {messages > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full flex items-center justify-center"
                >
                  {messages}
                </motion.span>
              )}
            </motion.button>

            <motion.button
              className={`relative p-3 rounded-xl ${theme.hover} transition-colors`}
              onClick={() => setShowNotifications(!showNotifications)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <Bell className={`w-5 h-5 ${theme.textSecondary}`} />
              {notifications > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full flex items-center justify-center"
                >
                  {notifications}
                </motion.span>
              )}
            </motion.button>

            <div className="relative ml-1">
              <div className="p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full cursor-pointer">
                <img
                  src={user.avatar}
                  alt="Profile"
                  className="w-10 h-10 rounded-full border-2 border-[#0a0a0f]"
                />
              </div>
              <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-[#0a0a0f]" />
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Layout */}
      <div className="pt-16 flex max-w-7xl mx-auto">
        {/* Left Sidebar - Desktop */}
        <aside className={`hidden lg:block w-72 fixed left-0 top-16 bottom-0 ${darkMode ? 'border-r border-white/5' : ''} p-4 pb-24 overflow-y-auto scrollbar-hide`}>
          <nav className="space-y-1">
            {[
              { id: 'home', icon: Home, label: 'Home' },
              { id: 'discover', icon: Search, label: 'Discover' },
              { id: 'reels', icon: Film, label: 'Reels' },
              { id: 'live', icon: Radio, label: 'Live' },
              { id: 'messages', icon: MessageCircle, label: 'Messages', badge: messages },
              { id: 'notifications', icon: Bell, label: 'Alerts', badge: notifications },
              { id: 'profile', icon: User, label: 'Profile' },
            ].map((item) => (
              <motion.button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 ${
                  activeTab === item.id
                    ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30'
                    : theme.hover
                }`}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className={`p-2.5 rounded-xl transition-all duration-300 ${
                  activeTab === item.id
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 shadow-lg shadow-indigo-500/30'
                    : `${darkMode ? 'bg-white/5' : 'bg-gray-100'}`
                }`}>
                  <item.icon className={`w-5 h-5 ${activeTab === item.id ? 'text-white' : theme.textSecondary}`} />
                </div>
                <span className={`font-semibold ${activeTab === item.id ? theme.text : theme.textSecondary}`}>
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="ml-auto px-2.5 py-0.5 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full">
                    {item.badge}
                  </span>
                )}
              </motion.button>
            ))}
          </nav>

          <div className={`my-6 h-px ${darkMode ? 'bg-white/10' : 'bg-gray-200'}`} />

          {/* Quick Links */}
          <div className="space-y-1">
            <h3 className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${theme.textMuted}`}>Quick Access</h3>
            {[
              { icon: ShoppingBag, label: 'Marketplace', gradient: 'from-emerald-500 to-teal-500' },
              { icon: Gamepad2, label: 'Gaming', gradient: 'from-purple-500 to-pink-500' },
              { icon: Video, label: 'Videos', gradient: 'from-red-500 to-orange-500' },
              { icon: Users, label: 'Groups', gradient: 'from-blue-500 to-cyan-500' },
              { icon: TrendingUp, label: 'Trending', gradient: 'from-amber-500 to-yellow-500' },
              { icon: Crown, label: 'Premium', gradient: 'from-amber-400 to-orange-500' },
            ].map((link, idx) => (
              <motion.button
                key={idx}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-2xl ${theme.hover} transition-all group`}
                whileHover={{ x: 4 }}
              >
                <div className={`p-2 rounded-xl bg-gradient-to-r ${link.gradient} shadow-lg`}>
                  <link.icon className="w-4 h-4 text-white" />
                </div>
                <span className={`font-medium ${theme.textSecondary} group-hover:${theme.text} transition-colors`}>
                  {link.label}
                </span>
                {link.label === 'Premium' && (
                  <Diamond className="w-4 h-4 text-amber-400 ml-auto" />
                )}
              </motion.button>
            ))}
          </div>
        </aside>

        {/* Main Feed */}
        <main className="flex-1 lg:ml-72 lg:mr-80 min-h-screen">
          <div className="max-w-2xl mx-auto px-4 py-6">
            {/* Stories Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-4 mb-6`}
            >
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

            {/* Create Post Box */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-4 mb-6`}
            >
              <div className="flex items-center gap-4">
                <div className="p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full">
                  <img
                    src={user.avatar}
                    alt="Your avatar"
                    className="w-12 h-12 rounded-full border-2 border-[#14141f]"
                  />
                </div>
                <button
                  onClick={() => setShowCreatePost(true)}
                  className={`flex-1 text-left px-5 py-3.5 rounded-2xl ${darkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-100 hover:bg-gray-200'} ${theme.textMuted} transition-colors`}
                >
                  What's on your mind?
                </button>
              </div>
              <div className={`flex items-center gap-2 mt-4 pt-4 border-t ${theme.border}`}>
                {[
                  { icon: Video, label: 'Live', color: 'red' },
                  { icon: Camera, label: 'Photo', color: 'emerald' },
                  { icon: Music, label: 'Audio', color: 'amber' },
                ].map((item, idx) => (
                  <motion.button
                    key={idx}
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

            {/* Live Streams Banner */}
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
                <button className={`text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1`}>
                  See All <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
                {liveStreams.map((stream) => (
                  <LiveStreamCard key={stream.id} stream={stream} />
                ))}
              </div>
            </motion.section>

            {/* Feed Posts */}
            <div className="space-y-6">
              {posts.map((post, index) => (
                <PostCard key={post.id} post={post} index={index} />
              ))}
            </div>

            {/* Load More */}
            <div className="flex justify-center py-8">
              <motion.button
                className={`px-8 py-3 rounded-2xl ${darkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-100 hover:bg-gray-200'} ${theme.text} font-semibold transition-colors flex items-center gap-2`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span>Load More</span>
                <ChevronRight className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </main>

        {/* Right Sidebar - Desktop */}
        <aside className="hidden lg:block w-80 fixed right-0 top-16 bottom-0 p-4 overflow-y-auto scrollbar-hide">
          {/* Trending Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className={`${theme.bgCard} backdrop-blur-xl rounded-3xl border ${theme.border} p-5 mb-4`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-400" />
                <h3 className={`font-bold ${theme.text}`}>Trending Now</h3>
              </div>
              <button className={`text-sm ${theme.textMuted} hover:text-indigo-400 transition-colors`}>See All</button>
            </div>
            <div className="space-y-3">
              {trending.map((item, idx) => (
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
              {suggestions.map((user) => (
                <div key={user.id} className={`flex items-center justify-between py-3 group`}>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img src={user.avatar} alt={user.name} className="w-11 h-11 rounded-full object-cover" />
                      {user.verified && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-white" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className={`font-semibold text-sm ${theme.text}`}>{user.name}</p>
                      <p className={`text-xs ${theme.textMuted}`}>{user.mutuals} mutual friends</p>
                    </div>
                  </div>
                  <motion.button
                    className="px-4 py-1.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-semibold rounded-lg hover:shadow-lg hover:shadow-indigo-500/30 transition-all"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Follow
                  </motion.button>
                </div>
              ))}
            </div>
          </motion.div>
        </aside>
      </div>

      {/* Fullscreen Post Modal */}
      <AnimatePresence>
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
              <img
                src={fullscreenPost.media[0].url}
                alt=""
                className="w-full h-full object-contain"
              />
              <button
                onClick={() => setFullscreenPost(null)}
                className="absolute top-4 right-4 p-3 bg-black/50 backdrop-blur-md rounded-full hover:bg-black/70 transition-colors"
              >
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