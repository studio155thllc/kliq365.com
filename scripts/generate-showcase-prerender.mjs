#!/usr/bin/env node
/**
 * Generates static Showcase HTML for index.html prerender (instant first paint + SEO body).
 */
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SHOWCASE_HERO,
  SHOWCASE_MASCOT_POSTER,
  SHOWCASE_STATS,
  SHOWCASE_FEATURES,
  SHOWCASE_WHY,
  SHOWCASE_COMPARISON,
  SHOWCASE_FAQ,
  SHOWCASE_CTA,
  SHOWCASE_INSTALL_STEPS,
  showcaseCompareCellColor,
} from '../src/data/showcaseContent.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'src/static/generated');
mkdirSync(outDir, { recursive: true });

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
      <a href="#download" class="showcase-nav-link">Install App</a>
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
    <img class="showcase-hero-mascot" src="${SHOWCASE_MASCOT_POSTER}" alt="KLIQ365 mascot — friendly dragon character" width="220" height="220" decoding="async" fetchpriority="high">
    <div class="showcase-hero-badge">${SHOWCASE_HERO.badge}</div>
    <h1 class="showcase-hero-title">${SHOWCASE_HERO.title}</h1>
    <p class="showcase-hero-lead">${SHOWCASE_HERO.lead}</p>
    <p class="showcase-hero-sub">${SHOWCASE_HERO.sub}</p>
    <a href="${SHOWCASE_HERO.ctaHref}" class="showcase-cta-btn showcase-cta-btn-blue">${SHOWCASE_HERO.ctaLabel}</a>
    <div class="showcase-stats">
      ${SHOWCASE_STATS.map(([value, label]) => `<div class="showcase-stat-card"><div class="showcase-stat-value">${value}</div><div class="showcase-stat-label">${label}</div></div>`).join('')}
    </div>
  </section>
  <section class="showcase-section">
    <h2 class="showcase-section-title">Experience KLIQ365</h2>
    <p class="showcase-section-subtitle">Seamlessly synced across all your devices.</p>
  </section>
  <section class="showcase-section" style="text-align:center">
    <img src="${SHOWCASE_MASCOT_POSTER}" alt="" width="200" height="200" loading="lazy" decoding="async" style="width:200px;height:200px;border-radius:50%;object-fit:cover">
    <h3 style="font-size:1.8rem;font-weight:700;color:#6ee7b7;margin:1.5rem 0 0.75rem">Meet Our Friendly Dragon! 🐉</h3>
    <p style="color:#cbd5e1;max-width:500px;margin:0 auto;line-height:1.7">Our adorable mascot represents the spirit of KLIQ365 — friendly, playful, and always ready to help you connect.</p>
  </section>
  <section id="features" class="showcase-section">
    <h2 class="showcase-section-title">Everything You Need</h2>
    <p class="showcase-section-subtitle">One platform, infinite possibilities.</p>
    <div class="showcase-grid">
      ${SHOWCASE_FEATURES.map((f) => `<article class="showcase-card"><div class="showcase-card-icon" style="background:${f.gradient}">${f.icon}</div><h3>${f.title}</h3><p>${f.desc}</p></article>`).join('')}
    </div>
  </section>
  <section id="why-kliq365" class="showcase-section">
    <h2 class="showcase-section-title">Why KLIQ365</h2>
    <p class="showcase-section-subtitle">${SHOWCASE_WHY.subtitle}</p>
    <div class="showcase-why-grid">
      ${SHOWCASE_WHY.items.map(([title, body]) => `<article class="showcase-card"><h3>${title}</h3><p>${body}</p></article>`).join('')}
    </div>
  </section>
  <section id="comparison" class="showcase-section">
    <h2 class="showcase-section-title">${SHOWCASE_COMPARISON.title}</h2>
    <p class="showcase-section-subtitle">${SHOWCASE_COMPARISON.subtitle}</p>
    <p class="showcase-section-subtitle" style="max-width:780px;margin:0 auto 2rem">${SHOWCASE_COMPARISON.intro}</p>
    <div class="showcase-compare-wrap">
      <div class="showcase-compare-head">
        <div class="showcase-compare-feature">Features</div>
        <div style="color:#67e8f9">KLIQ365</div>
        ${SHOWCASE_COMPARISON.competitors.map((name) => `<div>${name}</div>`).join('')}
      </div>
      ${SHOWCASE_COMPARISON.rows.map((row) => `<div class="showcase-compare-row"><div class="showcase-compare-feature">${row[0]}</div>${row.slice(1).map((val, j) => `<div style="color:${showcaseCompareCellColor(val, j)};font-size:${val === '✓' || val === '✗' ? '1.25rem' : '0.75rem'}">${val}</div>`).join('')}</div>`).join('')}
    </div>
  </section>
  <section id="faq" class="showcase-section">
    <h2 class="showcase-section-title">Frequently Asked Questions</h2>
    <div class="showcase-faq">
      ${SHOWCASE_FAQ.map(([q, a]) => `<article class="showcase-faq-item"><h3>${q}</h3><p>${a}</p></article>`).join('')}
    </div>
  </section>
  <section id="download" class="showcase-section">
    <div class="showcase-cta-box">
      <h2 class="showcase-section-title" style="margin-bottom:1rem">${SHOWCASE_CTA.title}</h2>
      <p class="showcase-section-subtitle" style="margin-bottom:2rem">${SHOWCASE_CTA.subtitle}</p>
      <div class="showcase-cta-actions">
        <a href="/register" class="showcase-cta-btn showcase-cta-btn-mint">Get Started</a>
        <a href="/community-platform" class="showcase-cta-btn showcase-cta-btn-blue">Join the Community</a>
      </div>
      <details style="margin:1.5rem auto 0;max-width:34rem;text-align:left;color:#cbd5e1">
        <summary style="cursor:pointer;font-weight:700">How to install KLIQ365</summary>
        <ul style="padding-left:1.5rem;list-style:disc">
          ${SHOWCASE_INSTALL_STEPS.map((step) => `<li>${step}</li>`).join('')}
        </ul>
      </details>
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
      <a href="#download" class="showcase-footer-link">Install App</a>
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
