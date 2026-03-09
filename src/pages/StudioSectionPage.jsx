/**
 * Generic Creator Studio section page for /studio/*
 * Used for: analytics, revenue, audience, affiliate, support, ad-center.
 */
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, BarChart3, TrendingUp, Users, DollarSign, Heart, Zap, Shield } from 'lucide-react';

const SECTION_META = {
  analytics: {
    title: 'Performance analytics',
    subtitle: 'Authentic engagement metrics',
    icon: BarChart3,
    pill: 'Analytics',
    description:
      'Track views, watch time, saves and meaningful interactions. No vanity likes — only authentic engagement that matters.',
  },
  revenue: {
    title: 'Revenue',
    subtitle: 'Earnings & payouts',
    icon: TrendingUp,
    pill: 'Monetization',
    description:
      'See estimated earnings, payout history and top performing content. Creator-first: maximum revenue share to you.',
  },
  audience: {
    title: 'Audience insights',
    subtitle: 'Community & reach',
    icon: Users,
    pill: 'Audience',
    description:
      'Understand who you are reaching across Kliq365 — without intrusive tracking. High-level trends, not surveillance.',
  },
  affiliate: {
    title: 'Affiliate links',
    subtitle: 'Product recommendations',
    icon: DollarSign,
    pill: 'Affiliate',
    description:
      'Organize and track the products you recommend. Simple, transparent creator commerce — no dark patterns.',
  },
  support: {
    title: 'Support & tips',
    subtitle: 'Direct support from your community',
    icon: Heart,
    pill: 'Support',
    description:
      'Central place for tips, one-time support and memberships (coming soon). 100% aligned with creators.',
  },
  'ad-center': {
    title: 'Ad Center',
    subtitle: 'Ethical promotions',
    icon: Zap,
    pill: 'Tools',
    description:
      'Manage sponsorship-style promotions without injecting surveillance ads into feeds. Respectful by design.',
  },
};

export default function StudioSectionPage() {
  const navigate = useNavigate();

  let sectionKey = 'analytics';
  if (typeof window !== 'undefined') {
    const path = window.location.pathname || '';
    const parts = path.split('/').filter(Boolean);
    // /studio/<section>
    if (parts[0] === 'studio' && parts[1]) {
      sectionKey = parts[1];
    }
  }

  const meta = SECTION_META[sectionKey] || SECTION_META.analytics;
  const Icon = meta.icon;

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-['Outfit',sans-serif]">
      <link
        href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap"
        rel="stylesheet"
      />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/studio')}
                className="p-2 rounded-xl hover:bg-white/5 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer touch-manipulation"
                aria-label="Back to Creator Studio"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-amber-300 mb-0.5">{meta.pill}</p>
                  <h1 className="text-xl font-bold">{meta.title}</h1>
                  <p className="text-sm text-gray-400">{meta.subtitle}</p>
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
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="p-6 rounded-2xl border border-white/10 bg-white/5 mb-8">
          <p className="text-sm text-gray-300 leading-relaxed">{meta.description}</p>
          <p className="text-xs text-gray-500 mt-3">
            This is an early Creator Studio section. More detailed dashboards and tools will roll out here — keeping
            everything authentic, ad-free and creator-first.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/kliqtube"
            className="p-4 rounded-2xl bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 hover:opacity-90 transition"
          >
            <p className="text-sm font-semibold mb-1">Go to KliqTube</p>
            <p className="text-xs text-gray-300">
              Create and publish content. Your performance and revenue in this section will be based on KliqTube and
              Kliq365 activity.
            </p>
          </Link>
          <Link
            to="/collections"
            className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition"
          >
            <p className="text-sm font-semibold mb-1">Open Collections</p>
            <p className="text-xs text-gray-300">
              Manage saved videos, music, art and photography. Perfect companion for Creator Studio.
            </p>
          </Link>
        </div>
      </main>
    </div>
  );
}

