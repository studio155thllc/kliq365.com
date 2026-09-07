/**
 * Creator Studio - Creator hub (v p kliq365 features)
 * Analytics, monetization, collections, authentic engagement
 */
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Video,
  Music,
  Image,
  BookOpen,
  DollarSign,
  Users,
  TrendingUp,
  ChevronLeft,
  Home,
  Shield,
  Zap,
  Heart,
  Radio,
  Bot,
} from 'lucide-react';
import MascotMediaImporter from '@/components/MascotMediaImporter';

const STUDIO_SECTIONS = [
  {
    id: 'content',
    title: 'Content & Upload',
    items: [
      { icon: Video, label: 'KliqTube Hub', path: '/kliqtube', desc: 'Upload and manage videos' },
      { icon: Music, label: 'Music', path: '/studio/music', desc: 'Audio collections' },
      { icon: Radio, label: 'Kliq Radio', path: '/radio', desc: 'Personalized stations' },
      { icon: Image, label: 'Art & Photography', path: '/collections', desc: 'Curate your work' },
      { icon: BookOpen, label: 'My Collections', path: '/collections', desc: 'Saved videos, music, art' },
    ],
  },
  {
    id: 'analytics',
    title: 'Analytics & CRM',
    items: [
      { icon: BarChart3, label: 'Performance', path: '/studio/analytics', desc: 'Posts, likes, engagement' },
      { icon: Users, label: 'Audience', path: '/studio/audience', desc: 'Followers & reach' },
      { icon: Heart, label: 'Creator CRM', path: '/studio/crm', desc: 'Top fans & supporters' },
      { icon: TrendingUp, label: 'Revenue', path: '/studio/revenue', desc: 'Live gifts & earnings' },
    ],
  },
  {
    id: 'monetization',
    title: 'Monetization',
    items: [
      { icon: DollarSign, label: 'Affiliate Links', path: '/studio/affiliate', desc: 'Product recommendations' },
      { icon: Heart, label: 'Support & Tips', path: '/studio/support', desc: 'Gift-backed support' },
    ],
  },
  {
    id: 'tools',
    title: 'Tools & Settings',
    items: [
      { icon: Bot, label: 'AI creator tools', path: '/studio/ai', desc: 'Captions, hashtags, bio' },
      { icon: Shield, label: 'Privacy', path: '/privacy', desc: 'Data and privacy' },
      { icon: Zap, label: 'Ad Center', path: '/studio/ad-center', desc: 'Ethical promotions' },
    ],
  },
];

export default function StudioPage({ embedded = false }) {
  const navigate = useNavigate();

  return (
    <div className={embedded ? 'text-white font-[\'Outfit\',sans-serif]' : 'min-h-screen bg-[#0a0a0f] text-white font-[\'Outfit\',sans-serif]'}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      {!embedded && (
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer touch-manipulation" aria-label="Back">
                <ChevronLeft className="w-6 h-6" />
              </button>
              <Link to="/" className="p-2 rounded-xl hover:bg-white/5 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer touch-manipulation" aria-label="Home">
                <Home className="w-6 h-6" />
              </Link>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">Creator Studio</h1>
                  <p className="text-sm text-gray-400">Authentic. Ad-Free. Creator-First.</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold">
                Ad-Free
              </span>
            </div>
          </div>
        </div>
      </header>
      )}

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="space-y-10">
          {STUDIO_SECTIONS.map((section) => (
            <section key={section.id}>
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">{section.title}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {section.items.map((item) => (
                  <Link key={item.path} to={item.path}>
                    <div className="group p-5 rounded-2xl bg-white/5 border border-white/5 hover:border-amber-500/30 transition-all duration-300 hover:bg-white/[0.07]">
                      <div className="flex items-start gap-4">
                        <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 group-hover:from-amber-500/30 group-hover:to-orange-500/30 transition-colors">
                          <item.icon className="w-6 h-6 text-amber-400" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-white group-hover:text-amber-400 transition-colors">
                            {item.label}
                          </h3>
                          <p className="text-sm text-gray-500 mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">Brand mascot</h2>
          <MascotMediaImporter dark />
        </div>

        {/* Premium badge */}
        <div className="mt-12 p-6 rounded-2xl border border-white/10 bg-gradient-to-br from-amber-500/10 to-orange-500/5">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-6 h-6 text-amber-400" />
            <h3 className="font-bold">Creator-First Platform</h3>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed">
            No algorithmic manipulation. Chronological feeds. Authentic engagement. Maximum revenue to creators.
            Save to collections (Videos, Music, Art, Photography). Ad-free experience.
          </p>
        </div>
      </main>
    </div>
  );
}
