/**
 * Single source of truth for Showcase marketing copy.
 * Used by Showcase.jsx, generate-showcase-prerender.mjs, and prerender-marketing.mjs.
 */

export const SHOWCASE_HERO = {
  badge: '🐉 Meet Your New Social Home',
  title: 'The All-in-One Social Media Platform for Creators and Communities',
  lead:
    'KLIQ365 brings short-form video, live streaming, messaging, marketplace, gaming, and creator tools together in one social network. Built for creators, communities, and brands — shipping what works today, growing the rest with you.',
  sub: 'Your KLIQ365 profile is your social home: one place for posts, videos, live streams, marketplace content, communities, and creator growth tools.',
  ctaLabel: 'Create Your Free Profile',
  ctaHref: '/register',
};

/** Static prerender hero uses poster (video loads after React hydrates). */
export const SHOWCASE_MASCOT_POSTER = '/mascot/dragon-hero-poster.jpg';

export const SHOWCASE_STATS = [
  ['Unified', 'Social Experience'],
  ['Creator', 'Growth Focus'],
  ['Community', 'First Platform'],
  ['Launch', 'Ready Architecture'],
];

export const SHOWCASE_FEATURES = [
  {
    icon: '📹',
    gradient: 'linear-gradient(135deg, #ef4444, #ec4899)',
    title: 'Live Streaming',
    desc: 'Go live and share with your audience. Multi-guest rooms and gifts are expanding.',
  },
  {
    icon: '🎬',
    gradient: 'linear-gradient(135deg, #4f7cff, #8b5cf6)',
    title: 'Immersive Reels',
    desc: 'Post and watch short-form video clips in Reels.',
  },
  {
    icon: '💬',
    gradient: 'linear-gradient(135deg, #67e8f9, #4f7cff)',
    title: 'Messaging',
    desc: 'Private DMs that sync across your devices, plus video calls.',
  },
  {
    icon: '🛍️',
    gradient: 'linear-gradient(135deg, #6ee7b7, #67e8f9)',
    title: 'Marketplace',
    desc: 'Browse and list products — payments deepen as we grow.',
  },
  {
    icon: '🎮',
    gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)',
    title: 'Gaming Hub',
    desc: 'Play chess and more with friends on the platform.',
  },
  {
    icon: '📊',
    gradient: 'linear-gradient(135deg, #8b5cf6, #6ee7b7)',
    title: 'Creator Tools',
    desc: 'Profile, analytics surfaces, and studio tools for growing your presence.',
  },
];

export const SHOWCASE_WHY = {
  subtitle:
    'A professional all-in-one social media platform designed to help creators, communities, and brands grow with clarity and consistency.',
  items: [
    ['Built for creators', 'Plan, publish, engage, and scale with creator-focused workflows.'],
    ['Built for communities', 'Strengthen community culture with content, chat, and live interaction.'],
    ['Built for brands', 'Use a social marketplace and structured discovery to support campaign goals.'],
    ['Features at a glance', 'Short-form video, live streaming, messaging, gaming, marketplace, and monetization.'],
  ],
};

export const SHOWCASE_COMPARISON = {
  title: 'Why KLIQ365 Wins',
  subtitle: 'The best features from every platform, made better.',
  intro:
    'Inspired by the most popular social experiences, KLIQ365 brings multiple creator and community tools into one unified platform.',
  competitors: ['Instagram', 'TikTok', 'Facebook', 'Snapchat', 'Bigo'],
  rows: [
    ['Live streaming', '✓', 'Limited', '✓', '✗', '✓', '✓'],
    ['Live gifts', '✓', 'Limited', '✓', 'Limited', '✗', '✓'],
    ['Short video', '✓', '✓', '✓', 'Limited', '✓', '✗'],
    ['Stories', '✓', '✓', '✗', '✓', '✓', '✗'],
    ['Marketplace', '✓', 'Limited', '✓', '✓', '✗', '✗'],
    ['Jobs Board', '✓', '✗', '✗', '✓', '✗', '✗'],
    ['Games', '✓', '✗', '✗', '✓', '✓', '✓'],
    ['AI Tools', '✓', 'Limited', 'Limited', 'Limited', '✓', '✗'],
    ['Creator CRM', '✓', '✗', '✗', 'Limited', '✗', '✗'],
  ],
};

export const SHOWCASE_FAQ = [
  ['What is KLIQ365?', 'KLIQ365 is an all-in-one social media platform for creators, communities, and brands.'],
  ['Who should use KLIQ365?', 'Creators, community builders, and digital brands that want connected content, communication, and growth tools.'],
  ['Does KLIQ365 support creator monetization tools?', 'Yes. KLIQ365 includes creator monetization tools designed to support long-term growth.'],
];

export const SHOWCASE_CTA = {
  title: 'Ready to Grow with KLIQ365?',
  subtitle: 'Join the growing KLIQ365 community. A new way to connect, create, and grow.',
};

/** @param {string} val @param {number} colIndex */
export function showcaseCompareCellColor(val, colIndex) {
  if (val === '✓') return colIndex === 0 ? '#6ee7b7' : '#6ee7b7';
  if (val === '✗') return '#6b7280';
  return '#f59e0b';
}

export const SHOWCASE_INSTALL_STEPS = [
  'iPhone or iPad (Safari): tap Share, then Add to Home Screen.',
  'Android (Chrome): open the browser menu and select Install app or Add to Home screen.',
  'Desktop (Chrome or Edge): use the install icon in the address bar or look for Install in the browser menu.',
];
