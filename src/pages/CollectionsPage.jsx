/**
 * Collections - Saved content hub
 * Videos, Music, Art, Photography from KliqTube + saved posts
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, Bookmark, Play, Music, Image, Camera, Video, Trash2, ExternalLink,
  Sparkles, Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSyncStore } from '@/store/syncStore';

const COLLECTION_TABS = [
  { id: 'videos', label: 'Videos', icon: Video, gradient: 'from-red-500 to-orange-500' },
  { id: 'music', label: 'Music', icon: Music, gradient: 'from-violet-500 to-purple-500' },
  { id: 'art', label: 'Art', icon: Image, gradient: 'from-amber-500 to-yellow-500' },
  { id: 'photography', label: 'Photography', icon: Camera, gradient: 'from-cyan-500 to-teal-500' },
];

function formatDuration(seconds) {
  if (!seconds) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function CollectionsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('videos');

  const collections = useSyncStore((s) => s.collections) || { videos: [], music: [], art: [], photography: [] };
  const removeFromCollection = useSyncStore((s) => s.removeFromCollection);

  const items = collections[activeTab] || [];
  const totalCount = Object.values(collections).reduce((a, arr) => a + (arr?.length || 0), 0);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-['Outfit',sans-serif]">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 transition-colors">
                <ChevronLeft className="w-6 h-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-500">
                  <Bookmark className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">Collections</h1>
                  <p className="text-sm text-gray-400">{totalCount} items saved across all collections</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-1">
                <Shield className="w-3 h-3" />
                Ad-Free
              </span>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-6 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {COLLECTION_TABS.map((tab) => {
              const Icon = tab.icon;
              const count = (collections[tab.id] || []).length;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold transition-all shrink-0 ${
                    activeTab === tab.id
                      ? `bg-gradient-to-r ${tab.gradient} text-white`
                      : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {tab.label}
                  <span className={`text-xs ${activeTab === tab.id ? 'text-white/80' : 'text-gray-500'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {items.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-20"
            >
              <div className="p-6 rounded-2xl bg-white/5 inline-flex mb-4">
                {(() => {
                  const TabIcon = COLLECTION_TABS.find((t) => t.id === activeTab)?.icon || Bookmark;
                  return <TabIcon className="w-16 h-16 text-gray-600" />;
                })()}
              </div>
              <h2 className="text-xl font-bold mb-2">No {activeTab} yet</h2>
              <p className="text-gray-500 mb-6 max-w-sm mx-auto">
                Save videos and content from KliqTube to your collections. Your curations appear here.
              </p>
              <Link
                to="/kliqtube"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 font-semibold hover:opacity-90"
              >
                <Play className="w-5 h-5" />
                Explore KliqTube
              </Link>
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {items.map((item, i) => (
                <motion.div
                  key={(item.id || item.uuid) + i}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="group rounded-2xl overflow-hidden bg-white/5 border border-white/5 hover:border-violet-500/30"
                >
                  <div className="relative aspect-video">
                    <img
                      src={item.thumbnail}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Link
                        to="/kliqtube"
                        className="p-3 rounded-full bg-white/20 backdrop-blur-sm"
                        aria-label={`Watch ${item.name} on KliqTube`}
                      >
                        <Play className="w-8 h-8 text-white ml-1" fill="currentColor" aria-hidden />
                      </Link>
                    </div>
                    {item.duration && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-xs font-semibold">
                        {formatDuration(item.duration)}
                      </span>
                    )}
                    <button
                      onClick={() => removeFromCollection(activeTab, item.id || item.uuid)}
                      className="absolute top-2 right-2 p-2 rounded-lg bg-black/60 hover:bg-red-500/80 transition-colors opacity-0 group-hover:opacity-100"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold line-clamp-2 mb-1">{item.name}</h3>
                    <p className="text-sm text-gray-500">
                      {item.channel?.displayName || 'Creator'}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Creator-first badge */}
        <div className="mt-12 p-6 rounded-2xl border border-white/10 bg-gradient-to-br from-violet-500/10 to-purple-500/5">
          <div className="flex items-center gap-3 mb-2">
            <Sparkles className="w-6 h-6 text-violet-400" />
            <h3 className="font-bold">Your Curated Space</h3>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed">
            Collections are private. No algorithms. Save what resonates. Creator-first, ad-free.
          </p>
        </div>
      </main>
    </div>
  );
}
