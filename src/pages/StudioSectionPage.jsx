/**
 * Creator Studio section — analytics, CRM, revenue, audience, AI tools (live data).
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Heart,
  Zap,
  Shield,
  Sparkles,
  Bot,
} from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import {
  fetchStudioAnalytics,
  fetchStudioAudience,
  fetchStudioCrm,
  fetchStudioRevenue,
  fetchAiUsage,
  suggestCaption,
  suggestHashtags,
  suggestBio,
  fetchCoinPacks,
  startCoinCheckout,
  fetchGiftWallet,
} from '@/api/creatorApi';
import InviteFriendsButton from '@/components/InviteFriendsButton';

const SECTION_META = {
  analytics: {
    title: 'Performance analytics',
    subtitle: 'Authentic engagement metrics',
    icon: BarChart3,
    pill: 'Analytics',
  },
  revenue: {
    title: 'Revenue',
    subtitle: 'Gifts & earnings',
    icon: TrendingUp,
    pill: 'Monetization',
  },
  audience: {
    title: 'Audience insights',
    subtitle: 'Community & reach',
    icon: Users,
    pill: 'Audience',
  },
  crm: {
    title: 'Creator CRM',
    subtitle: 'Top fans & supporters',
    icon: Heart,
    pill: 'CRM',
  },
  ai: {
    title: 'AI creator tools',
    subtitle: 'Captions, hashtags, bio',
    icon: Bot,
    pill: 'AI',
  },
  affiliate: {
    title: 'Affiliate links',
    subtitle: 'Product recommendations',
    icon: DollarSign,
    pill: 'Affiliate',
  },
  support: {
    title: 'Support & tips',
    subtitle: 'Community support',
    icon: Heart,
    pill: 'Support',
  },
  'ad-center': {
    title: 'Ad Center',
    subtitle: 'Ethical promotions',
    icon: Zap,
    pill: 'Tools',
  },
};

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}

export default function StudioSectionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSyncStore((s) => s.user);
  const isGuest = !user?.id || user.id === 'guest';

  const parts = (location.pathname || '').split('/').filter(Boolean);
  const sectionKey = parts[0] === 'studio' && parts[1] ? parts[1] : 'analytics';
  const meta = SECTION_META[sectionKey] || SECTION_META.analytics;
  const Icon = meta.icon;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [audience, setAudience] = useState(null);
  const [crm, setCrm] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [aiUsage, setAiUsage] = useState(null);
  const [aiTopic, setAiTopic] = useState('');
  const [aiOut, setAiOut] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [coinPacks, setCoinPacks] = useState([]);
  const [stripeEnabled, setStripeEnabled] = useState(false);
  const [walletBalance, setWalletBalance] = useState(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  useEffect(() => {
    if (isGuest) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    (async () => {
      try {
        if (sectionKey === 'analytics') setAnalytics(await fetchStudioAnalytics());
        else if (sectionKey === 'audience') setAudience(await fetchStudioAudience());
        else if (sectionKey === 'crm' || sectionKey === 'support') setCrm(await fetchStudioCrm());
        else if (sectionKey === 'revenue') {
          const [rev, packs, wallet] = await Promise.all([
            fetchStudioRevenue(),
            fetchCoinPacks().catch(() => ({ packs: [], stripeEnabled: false })),
            fetchGiftWallet().catch(() => null),
          ]);
          setRevenue(rev);
          setCoinPacks(Array.isArray(packs?.packs) ? packs.packs : []);
          setStripeEnabled(!!packs?.stripeEnabled);
          if (wallet) setWalletBalance(wallet.balance);
        } else if (sectionKey === 'ai') setAiUsage(await fetchAiUsage());
      } catch (e) {
        if (!cancelled) setError(e.message || 'Failed to load studio data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sectionKey, isGuest, user?.id]);

  const runAi = async (kind) => {
    setAiBusy(true);
    setAiOut('');
    try {
      if (kind === 'caption') {
        const r = await suggestCaption(aiTopic || 'creator life', 'friendly');
        setAiOut(r.caption);
      } else if (kind === 'hashtags') {
        const r = await suggestHashtags(aiTopic || 'creator life');
        setAiOut(r.hashtags);
      } else {
        const r = await suggestBio({
          name: user?.name,
          username: user?.username,
          currentBio: user?.bio,
        });
        setAiOut(r.suggestion);
      }
      setAiUsage(await fetchAiUsage());
    } catch (e) {
      setAiOut(e.message);
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-['Outfit',sans-serif]">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/studio')}
              className="p-2 rounded-xl hover:bg-white/5 min-w-[44px] min-h-[44px] flex items-center justify-center"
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
          <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-1">
            <Shield className="w-3 h-3" />
            Live
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {isGuest && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center space-y-3">
            <p className="text-gray-300">Sign in to open Creator Studio tools.</p>
            <Link
              to="/login?next=/studio"
              className="inline-flex px-5 py-2.5 rounded-xl font-semibold text-white no-underline"
              style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}
            >
              Log in
            </Link>
          </div>
        )}

        {error && <p className="text-sm text-red-400">{error}</p>}
        {loading && !isGuest && <p className="text-sm text-gray-500">Loading…</p>}

        {!isGuest && !loading && sectionKey === 'analytics' && analytics && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard label="Posts" value={analytics.overview.totalPosts} />
              <StatCard label="Likes" value={analytics.overview.totalLikes} />
              <StatCard label="Followers" value={analytics.overview.followers} />
              <StatCard
                label="Engagement"
                value={`${analytics.overview.engagementRate}%`}
                hint="Likes+comments vs followers"
              />
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="font-semibold mb-3">Top posts</h2>
              {analytics.topPosts.length === 0 ? (
                <p className="text-sm text-gray-500">Create posts to see performance here.</p>
              ) : (
                <ul className="space-y-3">
                  {analytics.topPosts.map((p) => (
                    <li key={p.id} className="flex justify-between gap-3 text-sm border-b border-white/5 pb-2">
                      <span className="text-gray-300 truncate">{p.content || '(media post)'}</span>
                      <span className="text-amber-300 whitespace-nowrap">{p.likes} likes</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        {!isGuest && !loading && sectionKey === 'audience' && audience && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
            <StatCard label="Followers tracked" value={audience.followers} />
            <h2 className="font-semibold">Recent followers</h2>
            {audience.recentFollowers.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-gray-500">Invite friends to grow your audience.</p>
                <InviteFriendsButton username={user?.username} />
              </div>
            ) : (
              <ul className="space-y-2">
                {audience.recentFollowers.map((f) => (
                  <li key={f.id} className="flex items-center gap-3">
                    <img src={f.avatar || '/kliq365_logo.png'} alt="" className="w-9 h-9 rounded-full object-cover" />
                    <Link to={`/user/${f.username}`} className="text-sm text-white no-underline hover:underline">
                      @{f.username}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {!isGuest && !loading && (sectionKey === 'crm' || sectionKey === 'support') && crm && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
            <p className="text-sm text-gray-400">
              Ranked by gifts + follow relationship — your working creator CRM.
            </p>
            {crm.topFans.length === 0 ? (
              <p className="text-sm text-gray-500">
                When fans send live gifts or follow you, they appear here with tiers (community → supporter → top fan).
              </p>
            ) : (
              <ul className="space-y-3">
                {crm.topFans.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 border-b border-white/5 pb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={f.avatar || '/kliq365_logo.png'} alt="" className="w-10 h-10 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{f.name}</p>
                        <p className="text-xs text-gray-500">
                          {f.username ? `@${f.username}` : f.id} · {f.tier} · score {f.score}
                        </p>
                      </div>
                    </div>
                    <div className="text-right text-xs text-amber-300 whitespace-nowrap">
                      {f.gifts} gifts · {f.coins}c
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {!isGuest && !loading && sectionKey === 'revenue' && revenue && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <StatCard label="Gifts received" value={revenue.giftsReceived} />
              <StatCard label="Gift coins" value={revenue.giftCoins} />
              <StatCard
                label="Est. creator share"
                value={`$${revenue.estimatedCreatorUsd}`}
                hint={`${revenue.creatorSharePercent}% of $${revenue.estimatedUsd}`}
              />
            </div>
            <p className="text-sm text-gray-400">{revenue.note}</p>
            {walletBalance != null && (
              <p className="text-sm text-amber-300">Your gift wallet: {walletBalance} coins</p>
            )}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3">
              <h2 className="font-semibold">Buy coins</h2>
              {!stripeEnabled ? (
                <p className="text-sm text-gray-500">
                  Stripe is not connected yet. Daily cheers still refill free coins. Set{' '}
                  <code className="text-amber-300">STRIPE_SECRET_KEY</code> on Railway to enable paid packs.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2">
                  {coinPacks.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={checkoutBusy}
                      onClick={async () => {
                        setCheckoutBusy(true);
                        try {
                          const out = await startCoinCheckout(p.id);
                          if (out.url) window.location.href = out.url;
                        } catch (e) {
                          setError(e.message);
                        } finally {
                          setCheckoutBusy(false);
                        }
                      }}
                      className="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-left hover:bg-white/5 disabled:opacity-50"
                    >
                      <p className="font-semibold text-sm">{p.name}</p>
                      <p className="text-xs text-amber-300 mt-1">
                        ${(p.amountUsdCents / 100).toFixed(2)} USD
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="font-semibold mb-3">Recent gifts</h2>
              {revenue.recent.length === 0 ? (
                <p className="text-sm text-gray-500">Go live and fans can send gifts from the live room panel.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {revenue.recent.map((g) => (
                    <li key={g.id} className="flex justify-between gap-2">
                      <span>
                        {g.emoji} from @{g.fromUsername}
                      </span>
                      <span className="text-amber-300">{g.coins}c</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {!isGuest && !loading && sectionKey === 'ai' && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Sparkles className="w-4 h-4 text-amber-300" />
              {aiUsage
                ? `${aiUsage.remaining} / ${aiUsage.dailyLimit} AI runs left today${
                    aiUsage.openaiConfigured ? '' : ' (template fallback — set OPENAI_API_KEY on API)'
                  }`
                : 'AI tools'}
            </div>
            <input
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Topic or vibe (e.g. morning coffee live)"
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-3 text-sm outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => runAi('caption')}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-amber-500 to-orange-500 disabled:opacity-50"
              >
                Caption
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => runAi('hashtags')}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-white/10 disabled:opacity-50"
              >
                Hashtags
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => runAi('bio')}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-white/10 disabled:opacity-50"
              >
                Bio
              </button>
            </div>
            {aiOut && (
              <pre className="whitespace-pre-wrap text-sm text-gray-200 bg-black/30 rounded-xl p-4 border border-white/5">
                {aiOut}
              </pre>
            )}
          </div>
        )}

        {!isGuest && !loading && (sectionKey === 'affiliate' || sectionKey === 'ad-center') && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-sm text-gray-400">
            This lane is reserved for affiliate tracking and ethical promotions. Core monetization today is{' '}
            <Link to="/studio/revenue" className="text-amber-300 hover:underline">
              live gifts / revenue
            </Link>{' '}
            and{' '}
            <Link to="/studio/crm" className="text-amber-300 hover:underline">
              creator CRM
            </Link>
            .
          </div>
        )}
      </main>
    </div>
  );
}
