/**
 * KliqTube - World's Most Advanced Social Video Platform
 * Integrated features from KliqTube 365 + VP Kliq365
 * PeerTube-style grid, Save to Collection, Connect, Share, Support Creator, Ad-Free
 */
import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, Search, Flame, Clock, Play, Users, Share2, Heart, Bookmark,
  ShoppingBag, CreditCard, Sparkles, Shield, UserPlus, Video, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSyncStore } from '@/store/syncStore';
import SEOEnhanced from '@/components/SEOEnhanced';

const SAMPLE_VIDEOS = [
  { id: '1', name: 'KLIQ365 Launch Highlights 2026', channel: { displayName: 'KLIQ365 Official', id: 'kliq', avatar: '/kliq365_logo.png' }, thumbnail: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800', duration: 324, views: 128400, likes: 8920, publishedAt: '2026-02-15', description: 'The biggest launch in social media history.', affiliateUrl: null, purchaseUrl: null },
  { id: '2', name: 'How to Go Live on KLIQ365', channel: { displayName: 'Creator Academy', id: 'academy', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150' }, thumbnail: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800', duration: 612, views: 45200, likes: 2340, publishedAt: '2026-02-14', description: 'Step-by-step guide to live streaming.', affiliateUrl: null, purchaseUrl: null },
  { id: '3', name: 'Epic Gaming Session with Friends', channel: { displayName: 'gaming_pro', id: 'gaming', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150' }, thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800', duration: 3600, views: 89200, likes: 5600, publishedAt: '2026-02-13', description: 'Late night battles!', affiliateUrl: 'https://example.com/gaming-gear', purchaseUrl: null },
  { id: '4', name: 'Digital Art Tutorial - Procreate Tips', channel: { displayName: 'sarah_creates', id: 'sarah', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' }, thumbnail: 'https://images.unsplash.com/photo-1634017839464-5c339bbe3c86?w=800', duration: 848, views: 23400, likes: 1890, publishedAt: '2026-02-12', description: 'Professional digital art workflow.', affiliateUrl: null, purchaseUrl: 'https://example.com/course' },
  { id: '5', name: 'Music Production Masterclass', channel: { displayName: 'music_session', id: 'music', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150' }, thumbnail: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800', duration: 1820, views: 15600, likes: 1200, publishedAt: '2026-02-11', description: 'From zero to release.', affiliateUrl: null, purchaseUrl: null },
  { id: '6', name: 'Santorini Travel Vlog 2026', channel: { displayName: 'travel_diaries', id: 'travel', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' }, thumbnail: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=800', duration: 720, views: 34200, likes: 2100, publishedAt: '2026-02-10', description: 'Greek paradise.', affiliateUrl: null, purchaseUrl: null },
  { id: '7', name: 'AI Tools for Creators', channel: { displayName: 'tech_review', id: 'tech', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150' }, thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800', duration: 545, views: 28900, likes: 1890, publishedAt: '2026-02-09', description: 'AI that works for you.', affiliateUrl: 'https://example.com/ai-tools', purchaseUrl: null },
  { id: '8', name: 'Cooking Show: Italian Night', channel: { displayName: 'cooking_master', id: 'cooking', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150' }, thumbnail: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800', duration: 1245, views: 18900, likes: 1450, publishedAt: '2026-02-08', description: 'Authentic Italian recipes.', affiliateUrl: null, purchaseUrl: null },
];

const CATEGORIES = [
  { id: '', label: 'All' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'music', label: 'Music' },
  { id: 'art', label: 'Art' },
  { id: 'tech', label: 'Tech' },
  { id: 'travel', label: 'Travel' },
  { id: 'education', label: 'Education' },
];

const COLLECTION_TYPES = [
  { id: 'videos', label: 'Videos', icon: Play },
  { id: 'music', label: 'Music', icon: null },
  { id: 'art', label: 'Art', icon: null },
  { id: 'photography', label: 'Photography', icon: null },
];

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatViews(n) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}

function formatDate(s) {
  const d = new Date(s);
  const now = new Date();
  const diff = Math.floor((now - d) / (1000 * 60 * 60 * 24));
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff}d ago`;
  if (diff < 30) return `${Math.floor(diff / 7)}w ago`;
  return `${Math.floor(diff / 30)}mo ago`;
}

export default function KliqTubePage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('recent');
  const [category, setCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showCollectionModal, setShowCollectionModal] = useState(null);
  const [showSupportCreatorModal, setShowSupportCreatorModal] = useState(null);
  const [showShareToast, setShowShareToast] = useState(false);

  const collections = useSyncStore((s) => s.collections) || { videos: [], music: [], art: [], photography: [] };
  const addToCollection = useSyncStore((s) => s.addToCollection);
  const followedVideoChannels = useSyncStore((s) => s.followedVideoChannels) || [];
  const followVideoChannel = useSyncStore((s) => s.followVideoChannel);

  const isInCollection = (videoId, type) =>
    (collections[type] || []).some((x) => (x.id || x.uuid) === videoId);

  const handleSaveToCollection = (video, type) => {
    addToCollection(type, { ...video, uuid: video.id });
    setShowCollectionModal(null);
  };

  const handleShare = async (video) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: video.name,
          text: video.description || video.name,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(`${video.name} - ${window.location.origin}/kliqtube`);
      }
      setShowShareToast(true);
      setTimeout(() => setShowShareToast(false), 2000);
    } catch (e) {}
  };

  const handleConnect = (video) => {
    setShowCollectionModal(video);
  };

  const handleSupportCreator = (video) => {
    setShowSupportCreatorModal(video);
  };

  const handleViewChannelContent = (channelId) => {
    setShowSupportCreatorModal(null);
    setSelectedVideo(null);
    // Filter to channel's videos - in a real app, navigate to channel page
    navigate('/kliqtube', { state: { filterChannel: channelId } });
  };

  const handleFollowChannel = (channelId) => {
    followVideoChannel(channelId);
  };

  const followSet = new Set(followedVideoChannels);

  const videos = useMemo(() => {
    let list = [...SAMPLE_VIDEOS];
    if (viewMode === 'following') {
      list = list.filter((v) => followSet.has(v.channel?.id));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          (v.channel?.displayName || '').toLowerCase().includes(q)
      );
    }
    if (category) {
      const catMap = { gaming: ['gaming'], music: ['music'], art: ['art'], tech: ['tech'], travel: ['travel'], education: ['education'] };
      const allowed = catMap[category];
      if (allowed) list = list.filter((v) => allowed.some((c) => v.name.toLowerCase().includes(c)));
    }
    return list;
  }, [viewMode, searchQuery, category, followedVideoChannels]);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-['Outfit',sans-serif]">
      <SEOEnhanced
        title="KliqTube — social video"
        description="Discover KliqTube social video on KLIQ365 with ad-free playback, chronological discovery, creator support tools, and curated collections."
      />
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

      {/* Ad-Free Badge */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500/90 to-teal-500/90 backdrop-blur-md border border-white/10 shadow-lg">
        <Shield className="w-4 h-4 text-white" />
        <span className="text-xs font-bold text-white">Ad-Free</span>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 transition-colors" aria-label="Go back">
                <ChevronLeft className="w-6 h-6" aria-hidden />
              </button>
              <h1 className="text-xl font-bold m-0">
                <Link to="/" className="flex items-center gap-2 text-white no-underline hover:opacity-90">
                  <img src="/kliq365_logo.png" alt="" className="w-10 h-10 rounded-full" aria-hidden />
                  <span>Kliq<span className="text-cyan-400">Tube</span> — social video</span>
                </Link>
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex rounded-xl overflow-hidden border border-white/10 bg-white/5">
                <button
                  onClick={() => setViewMode('recent')}
                  className={`px-4 py-2.5 text-sm font-semibold transition-all flex items-center gap-1.5 ${viewMode === 'recent' ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <Clock className="w-4 h-4" />
                  Recent
                </button>
                <button
                  onClick={() => setViewMode('trending')}
                  className={`px-4 py-2.5 text-sm font-semibold transition-all flex items-center gap-1.5 ${viewMode === 'trending' ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <Flame className="w-4 h-4" />
                  Trending
                </button>
                <button
                  onClick={() => setViewMode('following')}
                  className={`px-4 py-2.5 text-sm font-semibold transition-all flex items-center gap-1.5 ${viewMode === 'following' ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <Users className="w-4 h-4" />
                  Following
                </button>
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search videos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm w-56 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-500"
                />
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <span className="px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-400 font-medium">Ad-Free</span>
            <span className="text-gray-500">Creator-first · Chronological · Authentic content</span>
          </div>
        </div>
      </header>

      {/* Video Grid */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-sm font-semibold text-gray-400 tracking-wide uppercase mb-4">Browse videos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence mode="popLayout">
            {videos.map((video, i) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => setSelectedVideo(video)}
                className="group cursor-pointer rounded-2xl overflow-hidden bg-white/5 border border-white/5 hover:border-indigo-500/30 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-indigo-500/10"
              >
                <div className="relative aspect-video">
                  <img
                    src={video.thumbnail}
                    alt={video.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <Play className="w-8 h-8 text-white ml-1" fill="currentColor" />
                    </div>
                  </div>
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-xs font-semibold">
                    {formatDuration(video.duration)}
                  </span>
                  {(video.affiliateUrl || video.purchaseUrl) && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-amber-500/90 text-xs font-semibold">
                      Shop
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-white line-clamp-2 mb-2 group-hover:text-cyan-400 transition-colors">
                    {video.name}
                  </h3>
                  <div className="flex items-center gap-2">
                    <img src={video.channel?.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                    <span className="text-sm text-gray-400">{video.channel?.displayName}</span>
                  </div>
                  <div className="flex gap-3 mt-1 text-xs text-gray-500">
                    <span>{formatViews(video.views)} views</span>
                    <span>·</span>
                    <span>{formatDate(video.publishedAt)}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {videos.length === 0 && (
          <div className="text-center py-20">
            <Sparkles className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500">No videos match your filters. Try Recent or search.</p>
          </div>
        )}
      </main>

      {/* Video Modal - Actions */}
      <AnimatePresence mode="wait">
        {selectedVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setSelectedVideo(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25 }}
              className="max-w-4xl w-full bg-[#14141f] rounded-2xl border border-white/10 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="aspect-video bg-black">
                <img
                  src={selectedVideo.thumbnail}
                  alt={selectedVideo.name}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="p-6">
                <h2 className="text-xl font-bold mb-3">{selectedVideo.name}</h2>
                <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <img src={selectedVideo.channel?.avatar} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div>
                      <span className="font-medium block">{selectedVideo.channel?.displayName}</span>
                      <button
                        onClick={() => handleFollowChannel(selectedVideo.channel?.id)}
                        className={`text-sm font-semibold ${followSet.has(selectedVideo.channel?.id) ? 'text-emerald-400' : 'text-indigo-400 hover:text-indigo-300'}`}
                      >
                        {followSet.has(selectedVideo.channel?.id) ? '✓ Following' : '+ Follow'}
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-4 text-sm text-gray-400">
                    <span>{formatViews(selectedVideo.views)} views</span>
                    <span>{formatViews(selectedVideo.likes)} likes</span>
                    <span>{formatDate(selectedVideo.publishedAt)}</span>
                  </div>
                </div>
                <p className="text-gray-400 text-sm mb-4">{selectedVideo.description}</p>

                {/* Action bar */}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setShowCollectionModal(selectedVideo)}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 font-semibold text-sm hover:opacity-90 flex items-center gap-2"
                  >
                    <Bookmark className="w-4 h-4" />
                    Save to Collection
                  </button>
                  <button
                    onClick={() => handleShare(selectedVideo)}
                    className="px-4 py-2.5 rounded-xl bg-white/10 font-semibold text-sm hover:bg-white/20 flex items-center gap-2"
                  >
                    <Share2 className="w-4 h-4" />
                    Share
                  </button>
                  <button
                    onClick={() => handleConnect(selectedVideo)}
                    className="px-4 py-2.5 rounded-xl bg-white/10 font-semibold text-sm hover:bg-white/20 flex items-center gap-2"
                  >
                    <Heart className="w-4 h-4" />
                    Connect
                  </button>
                  <button
                    onClick={() => handleSupportCreator(selectedVideo)}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500/20 to-pink-500/20 border border-rose-500/30 text-rose-300 font-semibold text-sm hover:from-rose-500/30 flex items-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    Support Creator
                  </button>
                  {selectedVideo.affiliateUrl && (
                    <a
                      href={selectedVideo.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-amber-500/20 text-amber-400 font-semibold text-sm hover:bg-amber-500/30 flex items-center gap-2"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      Shop
                    </a>
                  )}
                  {selectedVideo.purchaseUrl && (
                    <a
                      href={selectedVideo.purchaseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 font-semibold text-sm hover:bg-emerald-500/30 flex items-center gap-2"
                    >
                      <CreditCard className="w-4 h-4" />
                      Buy
                    </a>
                  )}
                </div>
              </div>
              <div className="px-6 pb-6 flex justify-end">
                <button
                  onClick={() => setSelectedVideo(null)}
                  className="px-6 py-2 rounded-xl bg-white/10 hover:bg-white/20 font-medium"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Save to Collection modal */}
      <AnimatePresence>
        {showCollectionModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4"
            onClick={() => setShowCollectionModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-[#14141f] rounded-2xl border border-white/10 p-6 max-w-sm w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold mb-3">Add to Collection</h3>
              <p className="text-sm text-gray-400 mb-4">Choose a collection:</p>
              <div className="space-y-2">
                {COLLECTION_TYPES.map((type) => {
                  const Icon = type.icon || Bookmark;
                  const saved = isInCollection(showCollectionModal.id, type.id);
                  return (
                    <button
                      key={type.id}
                      onClick={() => handleSaveToCollection(showCollectionModal, type.id)}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                    >
                      <Icon className="w-5 h-5 text-indigo-400" />
                      <span className="font-medium">{type.label}</span>
                      {saved && <span className="ml-auto text-xs text-emerald-400">Saved</span>}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setShowCollectionModal(null)}
                className="mt-4 w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 font-medium"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Support Creator modal */}
      <AnimatePresence mode="wait">
        {showSupportCreatorModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4"
            onClick={() => setShowSupportCreatorModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#14141f] rounded-2xl border border-white/10 p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-400" />
                  Support Creator
                </h3>
                <button onClick={() => setShowSupportCreatorModal(null)} className="p-2 rounded-lg hover:bg-white/10">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex items-center gap-3 mb-6 p-3 rounded-xl bg-white/5">
                <img src={showSupportCreatorModal.channel?.avatar} alt="" className="w-14 h-14 rounded-full object-cover" />
                <div>
                  <span className="font-semibold block">{showSupportCreatorModal.channel?.displayName}</span>
                  <span className="text-sm text-gray-500">Creator</span>
                </div>
              </div>
              <p className="text-sm text-gray-400 mb-6">Show your support for this creator</p>
              <div className="space-y-2">
                <button
                  onClick={() => { handleFollowChannel(showSupportCreatorModal.channel?.id); setShowSupportCreatorModal(null); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <UserPlus className="w-5 h-5 text-indigo-400" />
                  <span>{followSet.has(showSupportCreatorModal.channel?.id) ? '✓ Following' : '+ Follow Channel'}</span>
                </button>
                <button
                  onClick={() => handleViewChannelContent(showSupportCreatorModal.channel?.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <Video className="w-5 h-5 text-cyan-400" />
                  <span>View All Content</span>
                </button>
                <button
                  onClick={() => { handleShare(showSupportCreatorModal); setShowSupportCreatorModal(null); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <Share2 className="w-5 h-5 text-emerald-400" />
                  <span>Share Their Work</span>
                </button>
                <button
                  onClick={() => { setShowCollectionModal(showSupportCreatorModal); setShowSupportCreatorModal(null); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <Bookmark className="w-5 h-5 text-violet-400" />
                  <span>Save to Collection</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share toast */}
      <AnimatePresence mode="wait">
        {showShareToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] px-6 py-3 rounded-full bg-emerald-500/90 text-white font-semibold shadow-lg"
          >
            Link copied!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
