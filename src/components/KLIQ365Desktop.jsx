import React, { useState } from 'react';
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Play,
  Users,
  Video,
  ShoppingBag,
  Briefcase,
  Gamepad2,
  Bell,
  Search,
  Home,
  Compass,
  Radio,
  Mail,
  User,
  Settings,
  Sun,
  Moon,
  Plus,
  Send,
  Eye,
  TrendingUp,
  X,
  MoreHorizontal,
  Image,
  Smile,
  MapPin,
  Zap,
} from 'lucide-react';

const KLIQ365Desktop = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [darkMode, setDarkMode] = useState(true);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [activeFilter, setActiveFilter] = useState('for-you');
  const [showLiveStream, setShowLiveStream] = useState(null);
  const [giftAnimation, setGiftAnimation] = useState(null);
  const [selectedChat, setSelectedChat] = useState(null);

  const [posts, setPosts] = useState([
    {
      id: 1,
      author: 'Sarah Chen',
      username: '@sarahcreates',
      avatar: '👩‍🎨',
      content: 'Just finished my latest digital art piece! 🎨 What do you think?',
      image: 'https://picsum.photos/600/400?random=1',
      likes: 1247,
      comments: 89,
      shares: 34,
      liked: false,
      saved: false,
      verified: true,
      time: '2h',
    },
    {
      id: 2,
      author: 'Marcus Johnson',
      username: '@marcusfit',
      avatar: '💪',
      content: 'Morning workout complete! 💪 Consistency beats intensity!',
      likes: 892,
      comments: 156,
      shares: 23,
      liked: true,
      saved: false,
      verified: true,
      time: '4h',
    },
    {
      id: 3,
      author: 'Tech Daily',
      username: '@techdaily',
      avatar: '🤖',
      content: 'BREAKING: New AI can generate entire apps! 🚀 #AI #Technology',
      image: 'https://picsum.photos/600/300?random=3',
      likes: 3421,
      comments: 234,
      shares: 567,
      liked: false,
      saved: true,
      verified: true,
      time: '5h',
    },
  ]);

  const [liveStreams] = useState([
    {
      id: 1,
      host: 'DJ Pulse',
      avatar: '🎧',
      title: 'Late Night Vibes 🌙',
      viewers: 12453,
      category: 'Music',
      thumbnail: 'https://picsum.photos/400/225?random=10',
    },
    {
      id: 2,
      host: 'ProGamer99',
      avatar: '🎮',
      title: 'Ranked to Diamond! 💎',
      viewers: 8921,
      category: 'Gaming',
      thumbnail: 'https://picsum.photos/400/225?random=11',
    },
    {
      id: 3,
      host: 'ChefMaria',
      avatar: '👩‍🍳',
      title: 'Italian Dinner 🇮🇹',
      viewers: 3247,
      category: 'Food',
      thumbnail: 'https://picsum.photos/400/225?random=12',
    },
    {
      id: 4,
      host: 'YogaLisa',
      avatar: '🧘‍♀️',
      title: 'Evening Flow',
      viewers: 1892,
      category: 'Wellness',
      thumbnail: 'https://picsum.photos/400/225?random=13',
    },
    {
      id: 5,
      host: 'CodeMaster',
      avatar: '👨‍💻',
      title: 'Building Startup',
      viewers: 2341,
      category: 'Tech',
      thumbnail: 'https://picsum.photos/400/225?random=14',
    },
    {
      id: 6,
      host: 'ArtistJane',
      avatar: '🎨',
      title: 'Live Painting',
      viewers: 1567,
      category: 'Art',
      thumbnail: 'https://picsum.photos/400/225?random=15',
    },
  ]);

  const [messages] = useState([
    {
      id: 1,
      name: 'Alex Thompson',
      avatar: '🧑‍💻',
      lastMessage: 'Hey! Did you see the new feature?',
      time: '2m',
      unread: 3,
      online: true,
    },
    {
      id: 2,
      name: 'Jessica Park',
      avatar: '👩‍🎤',
      lastMessage: 'Thanks for the collab! 🙌',
      time: '1h',
      unread: 0,
      online: true,
    },
    {
      id: 3,
      name: 'Gaming Squad',
      avatar: '🎮',
      lastMessage: 'Mike: Ready to play?',
      time: '3h',
      unread: 12,
      online: false,
    },
  ]);

  const [notifications] = useState([
    {
      id: 1,
      type: 'like',
      user: 'Marcus Johnson',
      content: 'liked your post',
      time: '5m',
      avatar: '💪',
    },
    {
      id: 2,
      type: 'follow',
      user: 'Emma Wilson',
      content: 'started following you',
      time: '12m',
      avatar: '👩‍🍳',
    },
    {
      id: 3,
      type: 'comment',
      user: 'Tech Daily',
      content: 'commented: "Great!"',
      time: '1h',
      avatar: '🤖',
    },
    {
      id: 4,
      type: 'live',
      user: 'DJ Pulse',
      content: 'is now live!',
      time: '2h',
      avatar: '🎧',
    },
  ]);

  const handleLike = (postId) =>
    setPosts(
      posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              liked: !p.liked,
              likes: p.liked ? p.likes - 1 : p.likes + 1,
            }
          : p
      )
    );
  const handleSave = (postId) =>
    setPosts(posts.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p)));
  const sendGift = (type) => {
    setGiftAnimation(type);
    setTimeout(() => setGiftAnimation(null), 2000);
  };
  const formatNumber = (num) =>
    num >= 1000000
      ? (num / 1000000).toFixed(1) + 'M'
      : num >= 1000
        ? (num / 1000).toFixed(1) + 'K'
        : num.toString();

  const theme = {
    bg: darkMode ? 'bg-gray-900' : 'bg-gray-100',
    card: darkMode ? 'bg-gray-800' : 'bg-white',
    text: darkMode ? 'text-white' : 'text-gray-900',
    textSecondary: darkMode ? 'text-gray-400' : 'text-gray-500',
    border: darkMode ? 'border-gray-700' : 'border-gray-200',
    hover: darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100',
    input: darkMode ? 'bg-gray-700' : 'bg-gray-100',
  };

  const DragonLogo = () => (
    <div className="flex items-center gap-2">
      <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-teal-500 rounded-full flex items-center justify-center shadow-lg">
        <span className="text-xl">🐉</span>
      </div>
      <div className="flex items-baseline">
        <span className="text-xl font-bold bg-gradient-to-r from-blue-400 via-purple-500 to-blue-600 bg-clip-text text-transparent">
          KLIQ
        </span>
        <span className="text-lg font-bold text-cyan-400">365</span>
      </div>
    </div>
  );

  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'discover', icon: Compass, label: 'Discover' },
    { id: 'live', icon: Radio, label: 'Live', badge: 6 },
    { id: 'reels', icon: Play, label: 'Reels' },
    { id: 'messages', icon: Mail, label: 'Messages', badge: 15 },
    { id: 'notifications', icon: Bell, label: 'Notifications', badge: 4 },
    { id: 'jobs', icon: Briefcase, label: 'Jobs' },
    { id: 'marketplace', icon: ShoppingBag, label: 'Marketplace' },
    { id: 'gaming', icon: Gamepad2, label: 'Gaming' },
    { id: 'groups', icon: Users, label: 'Groups' },
    { id: 'profile', icon: User, label: 'Profile' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  const Sidebar = () => (
    <aside
      className={`w-64 ${theme.card} h-screen fixed left-0 top-0 border-r ${theme.border} flex flex-col z-30`}
    >
      <div className={`p-4 border-b ${theme.border}`}>
        <DragonLogo />
      </div>
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === item.id ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white' : `${theme.text} ${theme.hover}`}`}
          >
            <item.icon size={20} />
            <span className="font-medium">{item.label}</span>
            {item.badge && (
              <span
                className={`ml-auto text-xs px-2 py-0.5 rounded-full ${activeTab === item.id ? 'bg-white/20' : 'bg-red-500 text-white'}`}
              >
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className={`p-4 border-t ${theme.border}`}>
        <button
          onClick={() => setShowCreatePost(true)}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-lg"
        >
          <Plus size={20} /> Create Post
        </button>
      </div>
      <div className={`p-4 border-t ${theme.border}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
            J
          </div>
          <div className="flex-1 min-w-0">
            <p className={`font-medium ${theme.text} truncate`}>John Doe</p>
            <p className={`text-sm ${theme.textSecondary} truncate`}>@johndoe</p>
          </div>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 rounded-lg ${theme.hover}`}
          >
            {darkMode ? (
              <Sun size={18} className={theme.textSecondary} />
            ) : (
              <Moon size={18} className={theme.textSecondary} />
            )}
          </button>
        </div>
      </div>
    </aside>
  );

  const PostCard = ({ post }) => (
    <div className={`${theme.card} rounded-2xl border ${theme.border} overflow-hidden`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-2xl">
            {post.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className={`font-semibold ${theme.text}`}>{post.author}</span>
              {post.verified && <span className="text-blue-500 text-sm">✓</span>}
              <span className={theme.textSecondary}>{post.username}</span>
              <span className={theme.textSecondary}>·</span>
              <span className={theme.textSecondary}>{post.time}</span>
            </div>
            <p className={`mt-2 ${theme.text}`}>{post.content}</p>
          </div>
          <button className={`p-2 rounded-lg ${theme.hover}`}>
            <MoreHorizontal size={20} className={theme.textSecondary} />
          </button>
        </div>
      </div>
      {post.image && (
        <img src={post.image} alt="" className="w-full object-cover max-h-96" />
      )}
      <div className={`p-4 flex items-center justify-between border-t ${theme.border}`}>
        <button
          onClick={() => handleLike(post.id)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${post.liked ? 'text-red-500 bg-red-500/10' : `${theme.textSecondary} ${theme.hover}`}`}
        >
          <Heart size={20} fill={post.liked ? 'currentColor' : 'none'} />
          <span className="font-medium">{formatNumber(post.likes)}</span>
        </button>
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-xl ${theme.textSecondary} ${theme.hover}`}
        >
          <MessageCircle size={20} />
          <span>{formatNumber(post.comments)}</span>
        </button>
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-xl ${theme.textSecondary} ${theme.hover}`}
        >
          <Share2 size={20} />
          <span>{formatNumber(post.shares)}</span>
        </button>
        <button
          onClick={() => handleSave(post.id)}
          className={`p-2 rounded-xl transition-all ${post.saved ? 'text-yellow-500 bg-yellow-500/10' : `${theme.textSecondary} ${theme.hover}`}`}
        >
          <Bookmark size={20} fill={post.saved ? 'currentColor' : 'none'} />
        </button>
      </div>
    </div>
  );

  const StoriesBar = () => (
    <div className={`${theme.card} rounded-2xl p-4 border ${theme.border}`}>
      <div className="flex gap-4 overflow-x-auto pb-2">
        <div className="flex flex-col items-center flex-shrink-0 cursor-pointer">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white">
            <Plus size={24} />
          </div>
          <span className={`text-xs mt-1 ${theme.text}`}>Add Story</span>
        </div>
        {['Sarah', 'Marcus', 'Emma', 'Alex', 'Jessica', 'Mike'].map((name, i) => (
          <div key={i} className="flex flex-col items-center flex-shrink-0 cursor-pointer">
            <div
              className={`w-16 h-16 rounded-full p-0.5 ${i < 4 ? 'bg-gradient-to-br from-pink-500 via-red-500 to-yellow-500' : 'bg-gray-600'}`}
            >
              <div className={`w-full h-full rounded-full ${theme.card} p-0.5`}>
                <img
                  src={`https://picsum.photos/64/64?random=${i + 40}`}
                  className="w-full h-full rounded-full object-cover"
                  alt=""
                />
              </div>
            </div>
            <span className={`text-xs mt-1 ${theme.text}`}>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const LiveStreamViewer = ({ stream }) => (
    <div className="fixed inset-0 bg-black z-50 flex">
      <div className="flex-1 relative">
        <img
          src={stream.thumbnail}
          alt=""
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />
        <button
          onClick={() => setShowLiveStream(null)}
          className="absolute top-4 left-4 p-3 bg-black/50 rounded-full hover:bg-black/70"
        >
          <X size={24} className="text-white" />
        </button>
        <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-3">
          <div className="bg-red-500 text-white px-4 py-2 rounded-full flex items-center gap-2 font-semibold">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            LIVE
          </div>
          <div className="bg-black/50 backdrop-blur-sm text-white px-4 py-2 rounded-full flex items-center gap-2">
            <Eye size={16} />
            {formatNumber(stream.viewers)}
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500 to-orange-500 flex items-center justify-center text-3xl">
              {stream.avatar}
            </div>
            <div>
              <p className="text-white font-bold text-2xl">{stream.host}</p>
              <p className="text-gray-300 text-lg">{stream.title}</p>
            </div>
            <button className="ml-auto bg-red-500 hover:bg-red-600 text-white px-8 py-3 rounded-full font-semibold text-lg">
              Follow
            </button>
          </div>
          {giftAnimation && (
            <div className="absolute bottom-40 left-1/2 -translate-x-1/2 animate-bounce text-8xl">
              {giftAnimation === 'rose' && '🌹'}
              {giftAnimation === 'heart' && '💖'}
              {giftAnimation === 'diamond' && '💎'}
              {giftAnimation === 'rocket' && '🚀'}
              {giftAnimation === 'crown' && '👑'}
            </div>
          )}
          <div className="flex items-center gap-3 justify-center">
            {[
              { type: 'rose', icon: '🌹', price: 1 },
              { type: 'heart', icon: '💖', price: 5 },
              { type: 'diamond', icon: '💎', price: 10 },
              { type: 'rocket', icon: '🚀', price: 50 },
              { type: 'crown', icon: '👑', price: 100 },
            ].map((gift) => (
              <button
                key={gift.type}
                onClick={() => sendGift(gift.type)}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-sm p-4 rounded-2xl flex flex-col items-center gap-2 transition-all hover:scale-110"
              >
                <span className="text-3xl">{gift.icon}</span>
                <span className="text-sm text-yellow-400 flex items-center gap-1 font-semibold">
                  <Zap size={12} />
                  {gift.price}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="w-96 bg-gray-900 flex flex-col border-l border-gray-800">
        <div className="p-4 border-b border-gray-800">
          <h3 className="text-white font-semibold text-lg flex items-center gap-2">
            <Users size={20} /> Live Chat
          </h3>
        </div>
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          {[
            '🎉 Amazing stream!',
            '❤️ Love it!',
            '🔥 Fire!',
            'First time here!',
            'Sent a 💎!',
            'You rock! 👏',
          ].map((msg, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex-shrink-0" />
              <div className="bg-gray-800 rounded-2xl rounded-tl-none px-4 py-2">
                <span className="text-blue-400 text-sm font-medium">
                  User{i + 1}
                </span>
                <p className="text-white">{msg}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-gray-800">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Send a message..."
              className="flex-1 bg-gray-800 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button className="bg-blue-600 hover:bg-blue-700 p-3 rounded-xl">
              <Send size={20} className="text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const MainContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="max-w-2xl mx-auto space-y-4">
            <StoriesBar />
            <div
              className={`${theme.card} rounded-2xl p-2 flex gap-2 border ${theme.border}`}
            >
              {[
                { id: 'for-you', label: 'For You', icon: Zap },
                { id: 'following', label: 'Following', icon: Users },
                { id: 'trending', label: 'Trending', icon: TrendingUp },
              ].map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all font-medium ${activeFilter === filter.id ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white' : `${theme.text} ${theme.hover}`}`}
                >
                  <filter.icon size={18} />
                  {filter.label}
                </button>
              ))}
            </div>
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        );
      case 'live':
        return (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className={`text-3xl font-bold ${theme.text}`}>Live now on KLIQ365</h1>
                <p className={theme.textSecondary}>
                  {liveStreams.length} creators streaming
                </p>
              </div>
              <button className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-6 py-3 rounded-xl flex items-center gap-2 font-semibold shadow-lg">
                <Radio size={20} /> Go Live
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liveStreams.map((stream) => (
                <div
                  key={stream.id}
                  onClick={() => setShowLiveStream(stream)}
                  className={`${theme.card} rounded-2xl overflow-hidden cursor-pointer transition-all hover:scale-[1.02] hover:shadow-xl border ${theme.border}`}
                >
                  <div className="relative aspect-video">
                    <img
                      src={stream.thumbnail}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute top-3 left-3 bg-red-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1 font-semibold">
                      <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      LIVE
                    </div>
                    <div className="absolute bottom-3 right-3 bg-black/70 text-white text-sm px-3 py-1 rounded-full flex items-center gap-1">
                      <Eye size={14} />
                      {formatNumber(stream.viewers)}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-orange-500 flex items-center justify-center text-lg">
                        {stream.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold ${theme.text} truncate`}>
                          {stream.host}
                        </p>
                        <p className={`text-sm ${theme.textSecondary}`}>
                          {stream.category}
                        </p>
                      </div>
                    </div>
                    <p className={`mt-2 ${theme.text} truncate`}>
                      {stream.title}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      case 'messages':
        return (
          <div
            className={`${theme.card} rounded-2xl border ${theme.border} h-[calc(100vh-10rem)] flex overflow-hidden`}
          >
            <div className={`w-80 border-r ${theme.border} flex flex-col`}>
              <div className={`p-4 border-b ${theme.border}`}>
                <h2 className={`text-xl font-bold ${theme.text}`}>Messages</h2>
              </div>
              <div className="flex-1 overflow-y-auto">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    onClick={() => setSelectedChat(msg)}
                    className={`p-4 flex items-center gap-3 cursor-pointer transition-all ${selectedChat?.id === msg.id ? (darkMode ? 'bg-gray-700' : 'bg-gray-100') : theme.hover}`}
                  >
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xl">
                        {msg.avatar}
                      </div>
                      {msg.online && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold ${theme.text} truncate`}>
                        {msg.name}
                      </p>
                      <p
                        className={`text-sm ${theme.textSecondary} truncate`}
                      >
                        {msg.lastMessage}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs ${theme.textSecondary}`}>
                        {msg.time}
                      </p>
                      {msg.unread > 0 && (
                        <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
                          {msg.unread}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1 flex flex-col">
              {selectedChat ? (
                <>
                  <div
                    className={`p-4 border-b ${theme.border} flex items-center gap-3`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-lg">
                      {selectedChat.avatar}
                    </div>
                    <div>
                      <p className={`font-semibold ${theme.text}`}>
                        {selectedChat.name}
                      </p>
                      <p className="text-sm text-green-500">Online</p>
                    </div>
                  </div>
                  <div className="flex-1 p-4 overflow-y-auto">
                    <div className="space-y-4">
                      <div className="flex justify-start">
                        <div
                          className={`${theme.input} rounded-2xl rounded-bl-none px-4 py-2 max-w-xs`}
                        >
                          <p className={theme.text}>
                            {selectedChat.lastMessage}
                          </p>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <div className="bg-blue-600 text-white rounded-2xl rounded-br-none px-4 py-2 max-w-xs">
                          <p>Hey! Yes, it looks amazing! 🔥</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className={`p-4 border-t ${theme.border}`}>
                    <div className="flex gap-3">
                      <input
                        type="text"
                        placeholder="Type a message..."
                        className={`flex-1 ${theme.input} ${theme.text} px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500`}
                      />
                      <button className="bg-blue-600 hover:bg-blue-700 p-3 rounded-xl">
                        <Send size={20} className="text-white" />
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <Mail
                      size={64}
                      className={`mx-auto ${theme.textSecondary} mb-4`}
                    />
                    <p className={theme.textSecondary}>
                      Select a conversation
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      case 'notifications':
        return (
          <div className="max-w-2xl mx-auto">
            <h1 className={`text-2xl font-bold ${theme.text} mb-6`}>
              Notifications
            </h1>
            <div
              className={`${theme.card} rounded-2xl border ${theme.border} overflow-hidden`}
            >
              {notifications.map((notif, i) => (
                <div
                  key={notif.id}
                  className={`p-4 flex items-center gap-4 ${theme.hover} cursor-pointer ${i !== notifications.length - 1 ? `border-b ${theme.border}` : ''}`}
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xl">
                    {notif.avatar}
                  </div>
                  <div className="flex-1">
                    <p className={theme.text}>
                      <span className="font-semibold">{notif.user}</span>{' '}
                      {notif.content}
                    </p>
                    <p className={`text-sm ${theme.textSecondary}`}>
                      {notif.time}
                    </p>
                  </div>
                  {notif.type === 'follow' && (
                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium">
                      Follow
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      case 'profile':
        return (
          <div className="max-w-4xl mx-auto">
            <div
              className={`${theme.card} rounded-2xl border ${theme.border} overflow-hidden`}
            >
              <div className="h-48 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600" />
              <div className="px-6 pb-6">
                <div className="flex items-end -mt-16 gap-6">
                  <div className="w-32 h-32 rounded-full border-4 border-gray-800 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-5xl font-bold shadow-xl">
                    J
                  </div>
                  <div className="flex-1 pb-2">
                    <h1 className={`text-3xl font-bold ${theme.text}`}>
                      John Doe
                    </h1>
                    <p className={theme.textSecondary}>@johndoe</p>
                  </div>
                  <button
                    className={`${theme.card} border ${theme.border} ${theme.text} px-6 py-2 rounded-xl font-medium ${theme.hover}`}
                  >
                    Edit Profile
                  </button>
                </div>
                <p className={`${theme.text} mt-4`}>
                  🚀 Content creator | Tech enthusiast | Building awesome stuff
                  | ☕
                </p>
                <div className="flex gap-8 mt-6">
                  <div className="text-center">
                    <p className={`text-2xl font-bold ${theme.text}`}>1.2K</p>
                    <p className={theme.textSecondary}>Posts</p>
                  </div>
                  <div className="text-center cursor-pointer">
                    <p className={`text-2xl font-bold ${theme.text}`}>45.6K</p>
                    <p className={theme.textSecondary}>Followers</p>
                  </div>
                  <div className="text-center cursor-pointer">
                    <p className={`text-2xl font-bold ${theme.text}`}>892</p>
                    <p className={theme.textSecondary}>Following</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return (
          <div
            className={`${theme.card} rounded-2xl p-12 text-center border ${theme.border}`}
          >
            <h2 className={`text-2xl font-bold ${theme.text} mb-2`}>
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </h2>
            <p className={theme.textSecondary}>Coming soon!</p>
          </div>
        );
    }
  };

  return (
    <div className={`min-h-screen ${theme.bg}`}>
      <Sidebar />
      <main className="ml-64 p-6">
        <div
          className={`${theme.card} rounded-2xl p-4 mb-6 flex items-center gap-4 border ${theme.border}`}
        >
          <div className="flex-1 relative">
            <Search
              className={`absolute left-4 top-1/2 -translate-y-1/2 ${theme.textSecondary}`}
              size={20}
            />
            <input
              type="text"
              placeholder="Search KLIQ365..."
              className={`w-full ${theme.input} ${theme.text} pl-12 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
          </div>
        </div>
        <MainContent />
      </main>
      {showCreatePost && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowCreatePost(false)}
        >
          <div
            className={`${theme.card} rounded-2xl w-full max-w-lg p-6 m-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className={`text-xl font-bold ${theme.text}`}>
                Create Post
              </h2>
              <button
                onClick={() => setShowCreatePost(false)}
                className={`p-2 rounded-full ${theme.hover}`}
              >
                <X size={20} className={theme.textSecondary} />
              </button>
            </div>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                J
              </div>
              <textarea
                placeholder="What's on your mind?"
                className={`flex-1 ${theme.input} ${theme.text} p-3 rounded-xl resize-none h-32 focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
            </div>
            <div
              className={`flex items-center gap-2 p-3 rounded-xl ${theme.input} mb-4`}
            >
              <button className={`p-2 rounded-lg ${theme.hover}`}>
                <Image size={20} className="text-green-500" />
              </button>
              <button className={`p-2 rounded-lg ${theme.hover}`}>
                <Video size={20} className="text-blue-500" />
              </button>
              <button className={`p-2 rounded-lg ${theme.hover}`}>
                <MapPin size={20} className="text-red-500" />
              </button>
              <button className={`p-2 rounded-lg ${theme.hover}`}>
                <Smile size={20} className="text-yellow-500" />
              </button>
            </div>
            <button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-3 rounded-xl font-semibold">
              Post
            </button>
          </div>
        </div>
      )}
      {showLiveStream && (
        <LiveStreamViewer stream={showLiveStream} />
      )}
    </div>
  );
};

export default KLIQ365Desktop;
