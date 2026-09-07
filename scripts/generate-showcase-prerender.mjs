#!/usr/bin/env node
/**
 * Generates static Showcase HTML for index.html prerender (instant first paint + SEO body).
 */
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'src/static/generated');
mkdirSync(outDir, { recursive: true });

const FEATURES = [
  { icon: '📹', grad: 'linear-gradient(135deg, #ef4444, #ec4899)', title: 'Live Streaming', desc: 'Go live in HD with real-time gifts, multi-guest support, and beauty filters.' },
  { icon: '🎬', grad: 'linear-gradient(135deg, #4f7cff, #8b5cf6)', title: 'Immersive Reels', desc: 'Create viral short-form videos with trending sounds and AR effects.' },
  { icon: '💬', grad: 'linear-gradient(135deg, #67e8f9, #4f7cff)', title: 'Smart Messaging', desc: 'End-to-end encrypted chats, video calls, and AI translation.' },
  { icon: '🛍️', grad: 'linear-gradient(135deg, #6ee7b7, #67e8f9)', title: 'Marketplace', desc: 'Buy, sell, and discover products with secure payments.' },
  { icon: '🎮', grad: 'linear-gradient(135deg, #f59e0b, #ef4444)', title: 'Gaming Hub', desc: 'Play chess, poker, puzzles and more with friends.' },
  { icon: '📊', grad: 'linear-gradient(135deg, #8b5cf6, #6ee7b7)', title: 'Creator Tools', desc: 'Advanced analytics, monetization, and AI content assistant.' },
];

const WHY = [
  ['Built for creators', 'Plan, publish, engage, and scale with creator-focused workflows.'],
  ['Built for communities', 'Strengthen community culture with content, chat, and live interaction.'],
  ['Built for brands', 'Use a social marketplace and structured discovery to support campaign goals.'],
  ['Features at a glance', 'Short-form video, live streaming, messaging, gaming, marketplace, and monetization.'],
];

const COMPARE_ROWS = [
  ['Live + Gifts', '✓', 'Limited', '✓', '✗', '✓', '✓'],
  ['Live Gifts', '✓', 'Limited', '✓', 'Limited', '✗', '✓'],
  ['Short Video', '✓', '✓', '✓', 'Limited', '✓', '✗'],
  ['Stories', '✓', '✓', '✗', '✓', '✓', '✗'],
  ['Marketplace', '✓', 'Limited', '✓', '✓', '✗', '✗'],
  ['Jobs Board', '✓', '✗', '✗', '✓', '✗', '✗'],
  ['Games', '✓', '✗', '✗', '✓', '✓', '✓'],
  ['AI Tools', '✓', 'Limited', 'Limited', 'Limited', '✓', '✗'],
  ['Creator CRM', '✓', '✗', '✗', 'Limited', '✗', '✗'],
];

const FAQ = [
  ['What is KLIQ365?', 'KLIQ365 is an all-in-one social media platform for creators, communities, and brands.'],
  ['Who should use KLIQ365?', 'Creators, community builders, and digital brands that want connected content, communication, and growth tools.'],
  ['Does KLIQ365 support creator monetization tools?', 'Yes. KLIQ365 includes creator monetization tools designed to support long-term growth.'],
];

const STATS = [
  ['Unified', 'Social Experience'],
  ['Creator', 'Growth Focus'],
  ['Community', 'First Platform'],
  ['Launch', 'Ready Architecture'],
];

function cellColor(val, colIndex) {
  if (val === '✓') return colIndex === 0 ? '#6ee7b7' : '#6ee7b7';
  if (val === '✗') return '#6b7280';
  return '#f59e0b';
}

const html = `<div class="showcase-bg" aria-hidden="true">
  <div class="showcase-bg-bubble-blue"></div>
  <div class="showcase-bg-bubble-purple"></div>
</div>
<header class="showcase-header">
  <div class="showcase-header-row">
    <a class="showcase-brand" href="/">
      <img class="showcase-brand-logo" src="/kliq365_logo.png" alt="KLIQ365" width="52" height="52" decoding="async">
      <div class="showcase-brand-wordmark">
        <span class="showcase-brand-kl">KL</span><span class="showcase-brand-iq">IQ</span><span class="showcase-brand-365">365</span>
      </div>
    </a>
    <nav class="showcase-nav" aria-label="Showcase">
      <a href="#features" class="showcase-nav-link">Features</a>
      <a href="#comparison" class="showcase-nav-link">Compare</a>
      <a href="#download" class="showcase-nav-link">Download</a>
      <a href="/blog" class="showcase-nav-link">Blog</a>
    </nav>
    <div class="showcase-header-actions">
      <a href="/login" class="showcase-btn showcase-btn-secondary">Log In</a>
      <a href="/register" class="showcase-btn showcase-btn-primary">Get Started</a>
    </div>
  </div>
</header>
<main>
  <section class="showcase-hero">
    <img class="showcase-hero-mascot" src="/kliq365_mascot.png" alt="KLIQ365 mascot — friendly dragon character" width="220" height="220" decoding="async" fetchpriority="high">
    <div class="showcase-hero-badge">🐉 Meet Your New Social Home</div>
    <h1 class="showcase-hero-title">The All-in-One Social Media Platform for Creators and Communities</h1>
    <p class="showcase-hero-lead">KLIQ365 brings short-form video, live streaming, messaging, marketplace, gaming, creator tools, and monetization together in one powerful social network.</p>
    <p class="showcase-hero-sub">Your KLIQ365 profile is your social home: one place for posts, videos, live streams, marketplace content, communities, and creator growth tools.</p>
    <a href="/register" class="showcase-cta-btn showcase-cta-btn-blue">Create Your Free Profile</a>
    <div class="showcase-stats">
      ${STATS.map(([value, label]) => `<div class="showcase-stat-card"><div class="showcase-stat-value">${value}</div><div class="showcase-stat-label">${label}</div></div>`).join('')}
    </div>
  </section>
  <section class="showcase-section">
    <h2 class="showcase-section-title">Experience KLIQ365</h2>
    <p class="showcase-section-subtitle">Seamlessly synced across all your devices.</p>
  </section>
  <section class="showcase-section" style="text-align:center">
    <img src="/kliq365_mascot.png" alt="" width="200" height="200" loading="lazy" decoding="async" style="width:200px;height:200px;border-radius:50%;object-fit:cover">
    <h3 style="font-size:1.8rem;font-weight:700;color:#6ee7b7;margin:1.5rem 0 0.75rem">Meet Our Friendly Dragon! 🐉</h3>
    <p style="color:#cbd5e1;max-width:500px;margin:0 auto;line-height:1.7">Our adorable mascot represents the spirit of KLIQ365 — friendly, playful, and always ready to help you connect.</p>
  </section>
  <section id="features" class="showcase-section">
    <h2 class="showcase-section-title">Everything You Need</h2>
    <p class="showcase-section-subtitle">One platform, infinite possibilities.</p>
    <div class="showcase-grid">
      ${FEATURES.map((f) => `<article class="showcase-card"><div class="showcase-card-icon" style="background:${f.grad}">${f.icon}</div><h3>${f.title}</h3><p>${f.desc}</p></article>`).join('')}
    </div>
  </section>
  <section id="why-kliq365" class="showcase-section">
    <h2 class="showcase-section-title">Why KLIQ365</h2>
    <p class="showcase-section-subtitle">A professional all-in-one social media platform designed to help creators, communities, and brands grow.</p>
    <div class="showcase-why-grid">
      ${WHY.map(([title, body]) => `<article class="showcase-card"><h3>${title}</h3><p>${body}</p></article>`).join('')}
    </div>
  </section>
  <section id="comparison" class="showcase-section">
    <h2 class="showcase-section-title">Why KLIQ365 Wins</h2>
    <p class="showcase-section-subtitle">The best features from every platform, made better.</p>
    <div class="showcase-compare-wrap">
      <div class="showcase-compare-head">
        <div class="showcase-compare-feature">Features</div>
        <div style="color:#67e8f9">KLIQ365</div>
        <div>Instagram</div><div>TikTok</div><div>Facebook</div><div>Snapchat</div><div>Bigo</div>
      </div>
      ${COMPARE_ROWS.map((row) => `<div class="showcase-compare-row"><div class="showcase-compare-feature">${row[0]}</div>${row.slice(1).map((val, j) => `<div style="color:${cellColor(val, j)};font-size:${val === '✓' || val === '✗' ? '1.25rem' : '0.75rem'}">${val}</div>`).join('')}</div>`).join('')}
    </div>
  </section>
  <section id="faq" class="showcase-section">
    <h2 class="showcase-section-title">Frequently Asked Questions</h2>
    <div class="showcase-faq">
      ${FAQ.map(([q, a]) => `<article class="showcase-faq-item"><h3>${q}</h3><p>${a}</p></article>`).join('')}
    </div>
  </section>
  <section id="download" class="showcase-section">
    <div class="showcase-cta-box">
      <h2 class="showcase-section-title" style="margin-bottom:1rem">Ready to Grow with KLIQ365?</h2>
      <p class="showcase-section-subtitle" style="margin-bottom:2rem">Join the growing KLIQ365 community. A new way to connect, create, and grow.</p>
      <div class="showcase-cta-actions">
        <a href="#download" class="showcase-cta-btn showcase-cta-btn-blue">Download App</a>
        <a href="/register" class="showcase-cta-btn showcase-cta-btn-mint">Get Started</a>
        <a href="/community-platform" class="showcase-cta-btn showcase-cta-btn-blue">Join the Community</a>
      </div>
    </div>
  </section>
</main>
<footer class="showcase-footer">
  <div class="showcase-footer-inner">
    <div style="display:flex;align-items:center;gap:12px">
      <img src="/kliq365_logo.png" alt="KLIQ365" width="48" height="48" style="border-radius:50%" loading="lazy" decoding="async">
      <div class="showcase-brand-wordmark"><span class="showcase-brand-kl">KL</span><span class="showcase-brand-iq">IQ</span><span class="showcase-brand-365">365</span></div>
    </div>
    <p style="color:#6b7280;font-size:0.9rem;text-align:center;margin:0">© 2026 KLIQ365. All rights reserved.</p>
    <nav class="showcase-footer-links" aria-label="Footer">
      <a href="/" class="showcase-footer-link">Home</a>
      <a href="/showcase" class="showcase-footer-link">Features</a>
      <a href="/instagram-alternative" class="showcase-footer-link">Compare</a>
      <a href="/blog" class="showcase-footer-link">Blog</a>
      <a href="/showcase#download" class="showcase-footer-link">Download</a>
      <a href="/privacy" class="showcase-footer-link">Privacy Policy</a>
      <a href="/terms" class="showcase-footer-link">Terms of Service</a>
      <a href="/community" class="showcase-footer-link">Community Guidelines</a>
      <a href="/help" class="showcase-footer-link">Contact</a>
      <a href="/careers" class="showcase-footer-link">Careers</a>
    </nav>
  </div>
</footer>`;

writeFileSync(path.join(outDir, 'showcase-prerender.html'), html.trim() + '\n', 'utf8');
console.log('✓ Wrote showcase prerender HTML to src/static/generated/showcase-prerender.html');
