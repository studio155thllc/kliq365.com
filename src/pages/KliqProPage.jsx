/**
 * Kliq Pro - Premium Hub
 * World's most advanced social platform features
 * Ad-Free · Support Creators · Collections · Authentic Engagement
 */
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield, Heart, Bookmark, Sparkles, Crown, Video, Share2, Gift, Users,
  ChevronLeft, Zap, Globe
} from 'lucide-react';
import { motion } from 'framer-motion';

const FEATURES = [
  {
    id: 'ad-free',
    icon: Shield,
    title: '100% Ad-Free',
    description: 'No ads, no sponsored content, no algorithmic manipulation. Pure, uninterrupted experience.',
    gradient: 'from-emerald-500 to-teal-500',
    path: '/kliqtube',
    badge: 'Active',
  },
  {
    id: 'collections',
    icon: Bookmark,
    title: 'Collections',
    description: 'Organize videos, music, art & photography. Create and manage your own curated collections.',
    gradient: 'from-violet-500 to-purple-500',
    path: '/collections',
  },
  {
    id: 'support-creators',
    icon: Heart,
    title: 'Support Creators',
    description: 'Follow, share, save & buy directly from creators. Creator-first revenue model.',
    gradient: 'from-rose-500 to-pink-500',
    path: '/kliqtube',
  },
  {
    id: 'authentic',
    icon: Sparkles,
    title: 'Authentic Engagement',
    description: 'Chronological feeds. No vanity metrics. Genuine connections over likes.',
    gradient: 'from-amber-500 to-orange-500',
    path: '/',
  },
  {
    id: 'kliqtube',
    icon: Video,
    title: 'KliqTube',
    description: 'Video platform with PeerTube integration. Recent, Trending, Following feeds.',
    gradient: 'from-red-500 to-orange-500',
    path: '/kliqtube',
  },
  {
    id: 'studio',
    icon: Zap,
    title: 'Creator Studio',
    description: 'Publish, manage & grow. All-in-one creator dashboard.',
    gradient: 'from-indigo-500 to-purple-500',
    path: '/studio',
  },
];

export default function KliqProPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-['Outfit',sans-serif]">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

      {/* Hero */}
      <header className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 via-transparent to-purple-500/20" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.3),transparent)]" />
        <div className="relative max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 transition-colors">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <Link to="/" className="flex items-center gap-2">
              <img src="/KLIQ365-mascot.svg" alt="KLIQ" className="w-10 h-10 rounded-full" />
              <span className="text-xl font-bold">KLIQ365</span>
            </Link>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center py-8"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 mb-6">
              <Crown className="w-5 h-5 text-amber-400" />
              <span className="font-bold text-amber-300">Kliq Pro</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-3 bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
              World's Most Advanced Social Platform
            </h1>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Ad-free · Creator-first · Authentic · Chronological feeds
            </p>
          </motion.div>
        </div>
      </header>

      {/* Features Grid */}
      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat, i) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <Link to={feat.path}>
                  <div className="group h-full rounded-2xl overflow-hidden bg-white/5 border border-white/5 hover:border-indigo-500/30 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-indigo-500/10 p-6">
                    <div className={`inline-flex p-3 rounded-xl bg-gradient-to-r ${feat.gradient} mb-4`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors">
                        {feat.title}
                      </h3>
                      {feat.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold">
                          {feat.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-400 leading-relaxed">{feat.description}</p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>

        {/* Philosophy */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-16 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 p-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <Globe className="w-8 h-8 text-indigo-400" />
            <h2 className="text-2xl font-bold">Our Philosophy</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 text-gray-300">
            <div className="flex items-start gap-3">
              <Gift className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>No algorithmic feed manipulation — chronological only</span>
            </div>
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-violet-400 flex-shrink-0 mt-0.5" />
              <span>Creator-first: maximum revenue to creators</span>
            </div>
            <div className="flex items-start gap-3">
              <Share2 className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <span>Authentic engagement over vanity metrics</span>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
              <span>Privacy-focused with minimal data collection</span>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
