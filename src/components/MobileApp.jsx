import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Home, Search, PlusSquare,
  Film, User, Bell, Zap, Play, Users, Camera, Music, X, Check, Menu, ChevronLeft,
  Wifi, Battery, Signal, Radio, Video, Gift, Eye, Share2, Volume2, VolumeX, Star
} from 'lucide-react';
import { useSyncStore } from '../store/syncStore';

const MobileApp = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [darkMode] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [savedPosts, setSavedPosts] = useState(new Set());
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [activeStory, setActiveStory] = useState(null);
  
  const user = useSyncStore((state) => state.user);
  const posts = useSyncStore((state) => state.posts);
  const addPost = useSyncStore((state) => state.addPost);
  const updatePost = useSyncStore((state) => state.updatePost);

  const theme = darkMode ? {
    bg: '#0a0a0f',
    bgSecondary: '#12121a',
    text: '#ffffff',
    textSecondary: '#9ca3af',
    textMuted: '#6b7280',
    border: 'rgba(255, 255, 255, 0.1)',
  } : {
    bg: '#f8fafc',
    bgSecondary: '#ffffff',
    text: '#111827',
    textSecondary: '#4b5563',
    textMuted: '#9ca3af',
    border: 'rgba(0, 0, 0, 0.1)',
  };

  const stories = [
    { id: 1, username: 'Your Story', avatar: user.avatar, isOwn: true },
    { id: 2, username: 'sarah', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', hasStory: true, isLive: true, viewers: 1240 },
    { id: 3, username: 'mike_tech', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', hasStory: true },
    { id: 4, username: 'travel_girl', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', hasStory: true },
    { id: 5, username: 'foodie', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', hasStory: true },
  ];

  const mockPosts = [
    {
      id: 1,
      user: { name: 'Sarah Mitchell', username: 'sarah_creates', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', verified: true },
      content: 'Just launched my new digital art collection! 🎨✨',
      media: 'https://images.unsplash.com/photo-1634017839464-5c339bbe3c86?w=800',
      likes: 12847,
      comments: 892,
      timestamp: '2h',
      views: 45230
    },
    {
      id: 2,
      user: { name: 'Tech World', username: 'tech_maven', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', verified: true },
      content: 'The AI revolution is here! 🤖🚀',
      media: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800',
      likes: 45231,
      comments: 2341,
      timestamp: '4h',
      views: 125000
    },
  ];

  const reels = [
    {
      id: 1,
      user: { name: 'Dance Queen', username: 'dance_queen', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', verified: true },
      video: 'https://images.unsplash.com/photo-1547153760-18fc86324498?w=800',
      likes: '2.3M',
      comments: '45.2K',
      caption: 'New choreo alert! 💃🔥',
      music: 'Trending Sound · 1.2M'
    },
  ];

  const notifications = [
    { id: 1, type: 'like', user: 'sarah_creates', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', text: 'liked your post', time: '2m', image: 'https://images.unsplash.com/photo-1634017839464-5c339bbe3c86?w=100' },
    { id: 2, type: 'follow', user: 'mike_tech', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', text: 'started following you', time: '15m' },
    { id: 3, type: 'comment', user: 'travel_girl', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', text: 'commented: "Amazing!"', time: '1h', image: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=100' },
    { id: 4, type: 'live', user: 'art_by_ella', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', text: 'is live now', time: '5m' },
  ];

  const messages = [
    { id: 1, user: 'Sarah Mitchell', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', lastMessage: 'Hey! Check out my new collection 🎨', time: '2m', unread: 3, online: true },
    { id: 2, user: 'Mike Tech', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', lastMessage: 'The AI demo was incredible!', time: '15m', unread: 0, online: true },
    { id: 3, user: 'Travel Dreams', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', lastMessage: 'Sent you a photo', time: '1h', unread: 1, online: false },
  ];

  const toggleLike = (postId) => {
    const newLiked = new Set(likedPosts);
    if (newLiked.has(postId)) {
      newLiked.delete(postId);
    } else {
      newLiked.add(postId);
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

  const StatusBar = ({ light = false }) => (
    <div className={`flex items-center justify-between px-6 py-2 ${light ? 'text-white' : darkMode ? 'text-white' : 'text-gray-900'}`}>
      <span className="text-sm font-semibold">9:41</span>
      <div className="flex items-center gap-1.5">
        <Signal className="w-4 h-4" />
        <Wifi className="w-4 h-4" />
        <Battery className="w-5 h-5" />
      </div>
    </div>
  );

  const HomeScreen = () => (
    <div className="h-full flex flex-col" style={{ background: theme.bg }}>
      <div className="px-4 py-3 flex items-center justify-between" style={{ background: theme.bg }}>
        <div className="flex items-center gap-2">
          <img 
            src="/kliq365_logo.png" 
            alt="Kliq365 Logo" 
            className="w-9 h-9 rounded-xl object-contain"
            style={{ boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)' }}
          />
          <span className="text-xl font-black" style={{ color: theme.text }}>
            KLIQ<span style={{ background: 'linear-gradient(135deg, #06b6d4, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>365</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            onClick={() => setShowNotifications(true)}
            className="relative p-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.05)' }}
            whileTap={{ scale: 0.9 }}
          >
            <Bell className="w-5 h-5" style={{ color: theme.textSecondary }} />
            <span className="absolute -top-1 -right-1 w-5 h-5 text-[10px] font-bold text-white rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>5</span>
          </motion.button>
          <motion.button
            onClick={() => setShowMessages(true)}
            className="relative p-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.05)' }}
            whileTap={{ scale: 0.9 }}
          >
            <MessageCircle className="w-5 h-5" style={{ color: theme.textSecondary }} />
            <span className="absolute -top-1 -right-1 w-5 h-5 text-[10px] font-bold text-white rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>3</span>
          </motion.button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <div className="px-4 py-3">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide">
            {stories.map((story) => (
              <motion.div
                key={story.id}
                className="flex flex-col items-center gap-1.5 flex-shrink-0"
                onClick={() => {
                  if (!story.isOwn || story.hasStory) {
                    setActiveStory(story);
                    setShowStoryViewer(true);
                  }
                }}
                whileTap={{ scale: 0.95 }}
              >
                <div className="p-[2.5px] rounded-full" style={{ background: story.isLive ? 'linear-gradient(135deg, #ef4444, #ec4899, #8b5cf6)' : story.hasStory ? 'linear-gradient(135deg, #f59e0b, #ec4899, #8b5cf6)' : 'rgba(255,255,255,0.2)' }}>
                  <div className="p-[2px] rounded-full" style={{ background: theme.bg }}>
                    <div className="relative">
                      <img src={story.avatar} alt="" className="w-16 h-16 rounded-full object-cover" />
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
              </motion.div>
            ))}
          </div>
        </div>

        <div className="pb-24">
          {mockPosts.map((post) => {
            const isLiked = likedPosts.has(post.id);
            const isSaved = savedPosts.has(post.id);
            return (
              <motion.div
                key={post.id}
                className="mb-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="px-4 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-[2px] rounded-full" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899)' }}>
                      <img src={post.user.avatar} alt="" className="w-9 h-9 rounded-full border-2" style={{ borderColor: theme.bg }} />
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
                  <button><MoreHorizontal className="w-5 h-5" style={{ color: theme.textSecondary }} /></button>
                </div>
                <div className="aspect-square relative">
                  <img src={post.media} alt="" className="w-full h-full object-cover" />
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
                        onClick={() => toggleLike(post.id)}
                        whileTap={{ scale: 0.8 }}
                      >
                        <Heart className={`w-7 h-7 ${isLiked ? 'scale-110' : ''}`} style={{ color: isLiked ? '#ef4444' : theme.text }} fill={isLiked ? '#ef4444' : 'none'} />
                      </motion.button>
                      <button><MessageCircle className="w-7 h-7" style={{ color: theme.text }} /></button>
                      <button><Send className="w-6 h-6" style={{ color: theme.text }} /></button>
                    </div>
                    <motion.button
                      onClick={() => toggleSave(post.id)}
                      whileTap={{ scale: 0.8 }}
                    >
                      <Bookmark className="w-7 h-7" style={{ color: isSaved ? '#6366f1' : theme.text }} fill={isSaved ? '#6366f1' : 'none'} />
                    </motion.button>
                  </div>
                  <p className="font-semibold text-sm mb-1" style={{ color: theme.text }}>{(isLiked ? post.likes + 1 : post.likes).toLocaleString()} likes</p>
                  <p className="text-sm" style={{ color: theme.text }}><span className="font-semibold">{post.user.username}</span> {post.content}</p>
                  <button className="text-sm mt-1" style={{ color: theme.textMuted }}>View all {post.comments.toLocaleString()} comments</button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const ReelsScreen = () => {
    const reel = reels[0];
    const [reelLiked, setReelLiked] = useState(false);
    const [reelSaved, setReelSaved] = useState(false);
    const [isMuted, setIsMuted] = useState(true);

    return (
      <div className="h-full relative bg-black">
        <img src={reel.video} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 z-10">
          <StatusBar light />
          <div className="px-4 py-2 flex items-center justify-between">
            <span className="text-white text-lg font-bold">Reels</span>
            <button className="p-2"><Camera className="w-6 h-6 text-white" /></button>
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
          <button className="flex flex-col items-center">
            <div className="p-2 rounded-full bg-white/10 backdrop-blur-md"><MoreHorizontal className="w-7 h-7 text-white" /></div>
          </button>
          <div className="w-9 h-9 rounded-lg border-2 border-white flex items-center justify-center mt-2" style={{ background: 'linear-gradient(135deg, #6366f1, #ec4899)' }}>
            <Music className="w-5 h-5 text-white" />
          </div>
        </div>
        <div className="absolute bottom-3 left-3 right-16 px-4">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 bg-black/50 backdrop-blur-md rounded-full mb-2"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-white" /> : <Volume2 className="w-4 h-4 text-white" />}
          </button>
          <div className="flex items-center gap-3 mb-3">
            <div className="p-[2px] rounded-full" style={{ background: 'linear-gradient(135deg, #6366f1, #ec4899)' }}>
              <img src={reel.user.avatar} alt="" className="w-10 h-10 rounded-full border-2 border-black" />
            </div>
            <span className="text-white font-semibold">{reel.user.username}</span>
            {reel.user.verified && (
              <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)' }}>
                <Check className="w-2.5 h-2.5 text-white" />
              </div>
            )}
            <button className="ml-2 px-4 py-1.5 rounded-lg text-white text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>Follow</button>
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
    const categories = ['For You', 'Gaming', 'Music', 'Art', 'Food', 'Travel'];
    const [active, setActive] = useState('For You');

    return (
      <div className="h-full flex flex-col" style={{ background: theme.bg }}>
        <div className="px-4 py-3">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)' }}>
            <Search className="w-5 h-5" style={{ color: theme.textMuted }} />
            <input type="text" placeholder="Search KLIQ365..." className="flex-1 bg-transparent outline-none text-sm" style={{ color: theme.text }} />
          </div>
        </div>
        <div className="px-4 pb-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {categories.map((cat) => (
              <motion.button
                key={cat}
                onClick={() => setActive(cat)}
                className="px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap"
                style={{ background: active === cat ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.05)', color: active === cat ? 'white' : theme.textSecondary }}
                whileTap={{ scale: 0.95 }}
              >
                {cat}
              </motion.button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-1 pb-24 scrollbar-hide">
          <div className="grid grid-cols-3 gap-0.5">
            {[...Array(24)].map((_, i) => (
              <motion.div
                key={i}
                className="aspect-square relative overflow-hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                whileTap={{ scale: 0.95 }}
              >
                <img src={`https://picsum.photos/400?random=${i}`} alt="" className="w-full h-full object-cover" />
                {i % 5 === 0 && (
                  <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded bg-black/60 backdrop-blur-sm">
                    <Film className="w-3 h-3 text-white" />
                  </div>
                )}
                {i % 7 === 0 && (
                  <div className="absolute top-2 left-2 px-2 py-1 rounded text-white text-xs font-bold" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>LIVE</div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const ProfileScreen = () => {
    const [activeShowcaseTab, setActiveShowcaseTab] = useState('posts');
    
    const pinnedPosts = [
      { id: 1, image: 'https://images.unsplash.com/photo-1634017839464-5c339bbe3c86?w=400' },
      { id: 2, image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400' },
      { id: 3, image: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=400' },
    ];

    const achievements = [
      { type: 'verified', title: 'Verified Creator', icon: '✓', color: '#3b82f6' },
      { type: 'top_fan', title: 'Top Fan', icon: '🔥', color: '#ef4444' },
      { type: 'streamer', title: 'Live Streamer', icon: '📹', color: '#8b5cf6' },
    ];

    return (
      <div className="h-full overflow-y-auto scrollbar-hide" style={{ background: theme.bg }}>
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-lg font-bold" style={{ color: theme.text }}>{user.username}</span>
          <div className="flex items-center gap-3">
            <button className="p-2"><PlusSquare className="w-6 h-6" style={{ color: theme.text }} /></button>
            <button className="p-2"><Menu className="w-6 h-6" style={{ color: theme.text }} /></button>
          </div>
        </div>
        <div className="px-4">
          <div className="flex items-center gap-6 mb-4">
            <div className="p-[3px] rounded-full" style={{ background: 'linear-gradient(135deg, #6366f1, #ec4899)' }}>
              <img src={user.avatar} alt="" className="w-20 h-20 rounded-full border-3" style={{ borderColor: theme.bg }} />
            </div>
            <div className="flex-1 flex justify-around">
              <div className="text-center"><p className="font-bold text-lg" style={{ color: theme.text }}>{user.posts}</p><p className="text-xs" style={{ color: theme.textMuted }}>Posts</p></div>
              <div className="text-center"><p className="font-bold text-lg" style={{ color: theme.text }}>{user.followers.toLocaleString()}</p><p className="text-xs" style={{ color: theme.textMuted }}>Followers</p></div>
              <div className="text-center"><p className="font-bold text-lg" style={{ color: theme.text }}>{user.following}</p><p className="text-xs" style={{ color: theme.textMuted }}>Following</p></div>
            </div>
          </div>
          <div className="mb-4">
            <p className="font-semibold" style={{ color: theme.text }}>{user.name}</p>
            <p className="text-sm" style={{ color: theme.textMuted }}>Digital Creator</p>
            <p className="text-sm mt-1" style={{ color: theme.text }}>✨ Creating content that inspires<br />📍 Los Angeles, CA</p>
          </div>

          {/* Achievements Showcase */}
          <div className="mb-4 p-3 rounded-2xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
            <p className="text-xs font-semibold mb-2" style={{ color: theme.textMuted }}>Achievements</p>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {achievements.map((achievement, i) => (
                <motion.div
                  key={i}
                  className="flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl"
                  style={{ background: `${achievement.color}20` }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="text-lg">{achievement.icon}</span>
                  <span className="text-xs font-semibold whitespace-nowrap" style={{ color: achievement.color }}>{achievement.title}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Pinned Posts Showcase */}
          <div className="mb-4">
            <p className="text-xs font-semibold mb-2" style={{ color: theme.textMuted }}>Pinned Posts</p>
            <div className="grid grid-cols-3 gap-1 rounded-xl overflow-hidden">
              {pinnedPosts.map((post) => (
                <motion.div key={post.id} className="aspect-square relative" whileTap={{ scale: 0.95 }}>
                  <img src={post.image} alt="" className="w-full h-full object-cover" />
                  <div className="absolute top-1 right-1 p-1 rounded-full" style={{ background: 'rgba(0,0,0,0.5)' }}>
                    <Star className="w-3 h-3 text-yellow-400" fill="currentColor" />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="flex gap-2 mb-4">
            <motion.button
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
        </div>
        <div className="flex border-t" style={{ borderColor: theme.border }}>
          <button
            onClick={() => setActiveShowcaseTab('posts')}
            className="flex-1 py-3 flex justify-center"
            style={{ borderBottom: activeShowcaseTab === 'posts' ? `2px solid ${theme.text}` : 'none' }}
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke={activeShowcaseTab === 'posts' ? theme.text : theme.textMuted} strokeWidth="2"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></svg>
          </button>
          <button
            onClick={() => setActiveShowcaseTab('reels')}
            className="flex-1 py-3 flex justify-center"
          >
            <Film className="w-6 h-6" style={{ color: activeShowcaseTab === 'reels' ? theme.text : theme.textMuted }} />
          </button>
          <button
            onClick={() => setActiveShowcaseTab('saved')}
            className="flex-1 py-3 flex justify-center"
          >
            <Bookmark className="w-6 h-6" style={{ color: activeShowcaseTab === 'saved' ? theme.text : theme.textMuted }} />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-0.5 pb-24">
          {[...Array(9)].map((_, i) => (
            <div key={i} className="aspect-square"><img src={`https://picsum.photos/400?random=${i + 100}`} alt="" className="w-full h-full object-cover" /></div>
          ))}
        </div>
      </div>
    );
  };

  const NotificationsPanel = () => (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      className="fixed inset-0 z-50" style={{ background: theme.bg }}
    >
      <StatusBar />
      <div className="px-4 py-3 flex items-center gap-4 border-b" style={{ borderColor: theme.border }}>
        <motion.button
          onClick={() => setShowNotifications(false)}
          className="p-1"
          whileTap={{ scale: 0.9 }}
        >
          <ChevronLeft className="w-6 h-6" style={{ color: theme.text }} />
        </motion.button>
        <span className="text-lg font-bold" style={{ color: theme.text }}>Activity</span>
      </div>
      <div className="overflow-y-auto px-4 py-3 scrollbar-hide" style={{ height: 'calc(100% - 120px)' }}>
        <p className="text-sm font-semibold mb-3" style={{ color: theme.text }}>Today</p>
        {notifications.map((notif) => (
          <motion.div
            key={notif.id}
            className="flex items-center gap-3 py-3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="relative">
              <img src={notif.avatar} alt="" className="w-11 h-11 rounded-full" />
              {notif.type === 'live' && <div className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded text-[8px] font-bold text-white" style={{ background: 'linear-gradient(135deg, #ef4444, #ec4899)' }}>LIVE</div>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm" style={{ color: theme.text }}><span className="font-semibold">{notif.user}</span> {notif.text} <span style={{ color: theme.textMuted }}>{notif.time}</span></p>
            </div>
            {notif.image && <img src={notif.image} alt="" className="w-11 h-11 rounded object-cover" />}
            {notif.type === 'follow' && <motion.button className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }} whileTap={{ scale: 0.95 }}>Follow</motion.button>}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );

  const MessagesPanel = () => (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      className="fixed inset-0 z-50" style={{ background: theme.bg }}
    >
      <StatusBar />
      <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: theme.border }}>
        <div className="flex items-center gap-4">
          <motion.button
            onClick={() => setShowMessages(false)}
            className="p-1"
            whileTap={{ scale: 0.9 }}
          >
            <ChevronLeft className="w-6 h-6" style={{ color: theme.text }} />
          </motion.button>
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
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            className="px-4 py-3 flex items-center gap-3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="relative">
              <img src={msg.avatar} alt="" className="w-14 h-14 rounded-full" />
              {msg.online && <div className="absolute bottom-0 right-0 w-4 h-4 rounded-full border-2" style={{ background: '#10b981', borderColor: theme.bg }} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between"><span className="font-semibold text-sm" style={{ color: theme.text }}>{msg.user}</span><span className="text-xs" style={{ color: theme.textMuted }}>{msg.time}</span></div>
              <p className="text-sm truncate" style={{ color: msg.unread ? theme.text : theme.textMuted }}>{msg.lastMessage}</p>
            </div>
            {msg.unread > 0 && <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>{msg.unread}</div>}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );

  const renderScreen = () => {
    switch (activeTab) {
      case 'home': return <HomeScreen />;
      case 'discover': return <DiscoverScreen />;
      case 'reels': return <ReelsScreen />;
      case 'profile': return <ProfileScreen />;
      default: return <HomeScreen />;
    }
  };

  return (
    <div className="w-full max-w-[390px] h-[844px] mx-auto overflow-hidden rounded-[50px] relative" style={{ boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', border: '8px solid #1a1a1a' }}>
      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-[126px] h-[37px] bg-black rounded-[20px] z-50" />
      {activeTab !== 'reels' && <StatusBar />}
      <div className="h-full">{renderScreen()}</div>
      {activeTab !== 'reels' && (
        <div className="absolute bottom-0 left-0 right-0 px-6 py-3" style={{ background: `linear-gradient(to top, ${theme.bg}, transparent)` }}>
          <div className="absolute inset-x-0 bottom-0 h-20 backdrop-blur-xl" style={{ background: `${theme.bg}95` }} />
          <div className="relative w-full flex items-center justify-around">
            {[
              { id: 'home', icon: Home },
              { id: 'discover', icon: Search },
              { id: 'create', icon: PlusSquare, special: true },
              { id: 'reels', icon: Film },
              { id: 'profile', icon: User },
            ].map((item) => (
              <motion.button
                key={item.id}
                onClick={() => !item.special && setActiveTab(item.id)}
                className="p-3 rounded-2xl"
                style={{ background: item.special ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : activeTab === item.id ? 'rgba(255,255,255,0.1)' : 'transparent' }}
                whileTap={{ scale: 0.9 }}
              >
                <item.icon className="w-6 h-6" style={{ color: item.special ? 'white' : activeTab === item.id ? theme.text : theme.textMuted }} />
              </motion.button>
            ))}
          </div>
        </div>
      )}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/30 rounded-full z-50" />
      <AnimatePresence>
        {showNotifications && <NotificationsPanel />}
        {showMessages && <MessagesPanel />}
      </AnimatePresence>
    </div>
  );
};

export default MobileApp;