/**
 * RealConnect - Authentic Dating by KLIQ365
 * High-resolution, advanced UI. Swipe cards, Real Moments, Like/Pass/SuperLike, Match modal.
 */
import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, Heart, X, Star, MessageCircle, Sparkles, MapPin, Settings,
  Check, Briefcase, GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSyncStore } from '@/store/syncStore';

// Sample dating profiles (Real Moments style: back + front photos)
const DATING_PROFILES = [
  { id: '1', name: 'Alex', age: 26, city: 'Los Angeles', distance: 3, occupation: 'Designer', education: 'UCLA', interests: [{ emoji: '🎨', name: 'Art' }, { emoji: '☕', name: 'Coffee' }, { emoji: '✈️', name: 'Travel' }], verified: true, backPhoto: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200', frontPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400', caption: 'Perfect afternoon at the beach 🌊' },
  { id: '2', name: 'Jordan', age: 28, city: 'San Francisco', distance: 12, occupation: 'Developer', education: 'Stanford', interests: [{ emoji: '🎮', name: 'Gaming' }, { emoji: '🍕', name: 'Pizza' }, { emoji: '🎸', name: 'Music' }], verified: true, backPhoto: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200', frontPhoto: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400', caption: 'Late night coding session' },
  { id: '3', name: 'Sam', age: 24, city: 'Austin', distance: 28, occupation: 'Photographer', education: 'UT Austin', interests: [{ emoji: '📷', name: 'Photography' }, { emoji: '🌅', name: 'Sunsets' }, { emoji: '🏃', name: 'Running' }], verified: false, backPhoto: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1200', frontPhoto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400', caption: 'Golden hour vibes' },
  { id: '4', name: 'Taylor', age: 27, city: 'New York', distance: 45, occupation: 'Marketing', education: 'NYU', interests: [{ emoji: '🎬', name: 'Movies' }, { emoji: '🍷', name: 'Wine' }, { emoji: '✈️', name: 'Travel' }], verified: true, backPhoto: 'https://images.unsplash.com/photo-1506089676908-3592f738265d?w=1200', frontPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400', caption: 'City lights never get old' },
  { id: '5', name: 'Casey', age: 25, city: 'Miami', distance: 62, occupation: 'Fitness Coach', education: 'FSU', interests: [{ emoji: '💪', name: 'Fitness' }, { emoji: '🏖️', name: 'Beach' }, { emoji: '🥗', name: 'Health' }], verified: true, backPhoto: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=1200', frontPhoto: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400', caption: 'Sunrise workout complete' },
];

const DAILY_PROMPTS = [
  { id: 1, text: "Show your authentic self right now", emoji: "✨" },
  { id: 2, text: "Where are you and what are you doing?", emoji: "📍" },
  { id: 3, text: "Share your current vibe", emoji: "🎭" },
  { id: 4, text: "What's making you happy today?", emoji: "😊" },
];

export default function DatingPage() {
  const navigate = useNavigate();
  const user = useSyncStore((s) => s.user);
  const [discoveryMode, setDiscoveryMode] = useState('realmoments');
  const [profiles, setProfiles] = useState([...DATING_PROFILES]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [newMatch, setNewMatch] = useState(null);
  const [swipeDirection, setSwipeDirection] = useState(null);
  const [dailyPrompt] = useState(() => DAILY_PROMPTS[Math.floor(Math.random() * DAILY_PROMPTS.length)]);

  const currentProfile = profiles[currentIndex];

  const handleLike = () => {
    if (!currentProfile) return;
    setSwipeDirection('right');
    setTimeout(() => {
      if (Math.random() > 0.7) { // Simulated match
        setNewMatch(currentProfile);
        setShowMatchModal(true);
      }
      setCurrentIndex((i) => Math.min(i + 1, profiles.length - 1));
      setSwipeDirection(null);
    }, 400);
  };

  const handlePass = () => {
    if (!currentProfile) return;
    setSwipeDirection('left');
    setTimeout(() => {
      setCurrentIndex((i) => Math.min(i + 1, profiles.length - 1));
      setSwipeDirection(null);
    }, 400);
  };

  const handleSuperLike = () => {
    if (!currentProfile) return;
    setSwipeDirection('up');
    setTimeout(() => {
      setNewMatch(currentProfile);
      setShowMatchModal(true);
      setCurrentIndex((i) => Math.min(i + 1, profiles.length - 1));
      setSwipeDirection(null);
    }, 400);
  };

  const discoveryTabs = [
    { id: 'realmoments', label: 'Real Moments', icon: Sparkles },
    { id: 'nearby', label: 'Nearby', icon: MapPin },
    { id: 'interests', label: 'Interests', icon: Heart },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-['Outfit',sans-serif]">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />

      {/* Header - HD 4K-ready */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0a0a0f]/95 backdrop-blur-2xl">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate(-1)} className="p-2.5 rounded-xl hover:bg-white/5 transition-all duration-200">
                <ChevronLeft className="w-6 h-6" strokeWidth={2.5} />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-lg shadow-rose-500/20">
                  <Heart className="w-6 h-6 text-white" fill="currentColor" strokeWidth={2} />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight">RealConnect</h1>
                  <p className="text-xs text-gray-500 font-medium">by KLIQ365</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/profile" className="p-2.5 rounded-xl hover:bg-white/5 transition-all" aria-label="Profile settings">
                <Settings className="w-5 h-5 text-gray-400" strokeWidth={2} aria-hidden />
              </Link>
              <button className="relative p-2.5 rounded-xl hover:bg-white/5 transition-all">
                <MessageCircle className="w-5 h-5 text-gray-400" strokeWidth={2} />
                <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center">3</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* HD Tab Buttons - Advanced UI */}
      <div className="max-w-2xl mx-auto px-4 py-4">
        <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
          {discoveryTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = discoveryMode === tab.id;
            return (
              <motion.button
                key={tab.id}
                onClick={() => setDiscoveryMode(tab.id)}
                className={`relative flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 px-4 py-3.5 rounded-xl font-semibold transition-all duration-300 ${
                  isActive
                    ? 'text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isActive && (
                  <motion.div
                    layoutId="datingTab"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 -z-10"
                    initial={false}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <Icon className="w-5 h-5 shrink-0" strokeWidth={2.5} />
                <span className="text-sm sm:text-base font-bold tracking-tight">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Daily Prompt Banner */}
      <div className="max-w-2xl mx-auto px-4 mb-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-gradient-to-r from-rose-500/20 via-orange-500/20 to-amber-500/20 border border-rose-500/30 p-4 flex items-center gap-4"
        >
          <span className="text-3xl">{dailyPrompt.emoji}</span>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-white text-sm sm:text-base">{dailyPrompt.text}</p>
            <p className="text-xs text-gray-500 mt-0.5">2 min left • Post to discover others</p>
          </div>
          <button className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 font-semibold text-sm shrink-0">
            📸 Post
          </button>
        </motion.div>
      </div>

      {/* Profile Card Stack */}
      <main className="max-w-2xl mx-auto px-4 pb-32">
        <div className="relative aspect-[9/16] max-h-[70vh] rounded-3xl overflow-hidden bg-white/5 border border-white/10 shadow-2xl">
          <AnimatePresence mode="wait">
            {currentProfile ? (
              <motion.div
                key={currentProfile.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: swipeDirection === 'left' ? -400 : swipeDirection === 'right' ? 400 : swipeDirection === 'up' ? -200 : 0,
                }}
                exit={{
                  opacity: 0,
                  scale: 0.9,
                  x: swipeDirection === 'left' ? -400 : swipeDirection === 'right' ? 400 : 0,
                }}
                transition={{ type: 'spring', damping: 25 }}
                className="absolute inset-0"
              >
                {/* Main back photo */}
                <img
                  src={currentProfile.backPhoto}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                  draggable={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                {/* Real Moments front camera inset */}
                <div className="absolute top-5 left-5 w-28 h-36 sm:w-32 sm:h-44 rounded-2xl overflow-hidden border-2 border-white/80 shadow-xl">
                  <img src={currentProfile.frontPhoto} alt="" className="w-full h-full object-cover" />
                  <div className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-lg bg-emerald-500/90 text-[10px] font-bold">
                    ✓ Real
                  </div>
                </div>

                {/* Profile info overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-lg">
                      {currentProfile.name}, {currentProfile.age}
                    </h2>
                    {currentProfile.verified && (
                      <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" strokeWidth={3} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-white/90 mb-3">
                    <MapPin className="w-4 h-4" />
                    <span>{currentProfile.distance} km away • {currentProfile.city}</span>
                  </div>
                  {currentProfile.caption && (
                    <p className="text-sm text-white/90 mb-3 bg-black/30 rounded-xl px-3 py-2 backdrop-blur-sm">
                      {currentProfile.caption}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 mb-2">
                    {currentProfile.interests?.map((int, i) => (
                      <span key={i} className="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold flex items-center gap-1">
                        {int.emoji} {int.name}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-white/80">
                    {currentProfile.occupation && (
                      <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" /> {currentProfile.occupation}</span>
                    )}
                    {currentProfile.education && (
                      <span className="flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5" /> {currentProfile.education}</span>
                    )}
                  </div>
                </div>

                {/* Info button */}
                <button className="absolute top-5 right-5 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white font-bold transition-colors">
                  ⓘ
                </button>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-8"
              >
                <span className="text-6xl mb-4">🎯</span>
                <p className="text-xl font-bold text-white mb-2">No more profiles for now</p>
                <p className="text-gray-500 text-sm text-center">Come back later or adjust your preferences</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* HD Action Buttons */}
        <div className="flex items-center justify-center gap-6 mt-8">
          <motion.button
            onClick={handlePass}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg shadow-red-500/30 hover:shadow-red-500/50 transition-shadow"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <X className="w-8 h-8 sm:w-10 sm:h-10 text-white" strokeWidth={3} />
          </motion.button>
          <motion.button
            onClick={handleSuperLike}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-shadow"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <Star className="w-7 h-7 sm:w-8 sm:h-8 text-white" fill="currentColor" strokeWidth={2} />
          </motion.button>
          <motion.button
            onClick={handleLike}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-lg shadow-rose-500/30 hover:shadow-rose-500/50 transition-shadow"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <Heart className="w-8 h-8 sm:w-10 sm:h-10 text-white" fill="currentColor" strokeWidth={2} />
          </motion.button>
        </div>
      </main>

      {/* Match Modal */}
      <AnimatePresence mode="wait">
        {showMatchModal && newMatch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
            onClick={() => setShowMatchModal(false)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25 }}
              className="max-w-md w-full rounded-3xl overflow-hidden bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500 p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-3xl font-extrabold text-white text-center mb-8">It's a Match! 🎉</h2>
              <div className="flex items-center justify-center gap-4 mb-8">
                <img src={user?.avatar || '/kliq365_logo.png'} alt="" className="w-24 h-24 rounded-full border-4 border-white object-cover" />
                <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center">
                  <Heart className="w-8 h-8 text-rose-500" fill="currentColor" />
                </div>
                <img src={newMatch.frontPhoto} alt="" className="w-24 h-24 rounded-full border-4 border-white object-cover" />
              </div>
              <p className="text-center text-white/95 font-semibold mb-8">You and {newMatch.name} liked each other!</p>
              <div className="space-y-3">
                <button
                  onClick={() => { setShowMatchModal(false); }}
                  className="w-full py-4 rounded-2xl bg-white text-rose-600 font-bold text-lg hover:bg-gray-100 transition-colors"
                >
                  Send a Message 💬
                </button>
                <button
                  onClick={() => setShowMatchModal(false)}
                  className="w-full py-3 text-white font-semibold hover:underline"
                >
                  Keep Swiping
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
