/**
 * After `vite build`, write crawlable HTML for marketing + policy routes.
 * Vercel serves dist/<path>/index.html before the SPA catch-all rewrite, so
 * fetch tools and search engines see real text without running React.
 *
 * Usage: node scripts/prerender-marketing.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const distDir = path.join(root, 'dist');
const siteOrigin = 'https://kliq365.com';

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function loadLegalPagesFromSource() {
  const src = fs.readFileSync(path.join(root, 'src/pages/LegalPage.jsx'), 'utf8');
  const pagesStart = src.indexOf('const PAGES = ');
  const pagesEnd = src.indexOf('};\n\n/** Short titles');
  if (pagesStart < 0 || pagesEnd < 0) {
    throw new Error('Could not locate PAGES in LegalPage.jsx');
  }
  let pagesCode = src.slice(pagesStart, pagesEnd + 2);
  pagesCode = pagesCode
    .replace(/\$\{KLIQ_STYLES\.accent\}/g, '#4f7cff')
    .replace(/\$\{KLIQ_STYLES\.accentAlt\}/g, '#67e8f9')
    .replace(/\$\{KLIQ_STYLES\.muted\}/g, '#9ca3af');

  const titlesStart = src.indexOf('const LEGAL_DOC_TITLE = ');
  const titlesEnd = src.indexOf('};\n\nfunction legalDocTitle');
  const descStart = src.indexOf('const LEGAL_META_DESCRIPTION = ');
  const descEnd = src.indexOf('};\n\nfunction legalMetaDescription');
  if (titlesStart < 0 || titlesEnd < 0 || descStart < 0 || descEnd < 0) {
    throw new Error('Could not locate title/description maps in LegalPage.jsx');
  }
  const titlesCode = src.slice(titlesStart, titlesEnd + 2);
  const descCode = src.slice(descStart, descEnd + 2);

  // eslint-disable-next-line no-new-func
  return new Function(`${pagesCode}\n${titlesCode}\n${descCode}\nreturn { PAGES, LEGAL_DOC_TITLE, LEGAL_META_DESCRIPTION };`)();
}

function wrapArticle({ h1, innerHtml, navLinks = [] }) {
  const links = navLinks
    .map(([href, label]) => `<a href="${href}" style="color:#67e8f9;margin-right:1rem">${label}</a>`)
    .join('');
  return `
<style>
  .prerender-main{font-family:Outfit,system-ui,sans-serif;background:#0a0a0f;color:#fff;min-height:100vh;padding:2rem 1.25rem}
  .prerender-main a{color:#67e8f9}
  .prerender-card{max-width:42rem;margin:0 auto;color:#9ca3af;line-height:1.7}
  .prerender-card h1{color:#fff;font-size:1.75rem;margin:1rem 0 1.25rem}
  .prerender-card h2{color:#4f7cff;font-size:1.15rem;margin:1.5rem 0 0.5rem}
  .prerender-card h3{color:#fff;font-size:1rem;margin:1rem 0 0.5rem}
  .prerender-nav{margin-bottom:1rem;font-size:0.9rem}
  .prerender-brand{font-weight:800;font-size:1.25rem;margin-bottom:0.5rem}
</style>
<main class="prerender-main" id="main" tabindex="-1">
  <div class="prerender-card">
    <div class="prerender-brand"><span style="color:#4f7cff">KL</span><span style="color:#8b5cf6">IQ</span><span style="background:linear-gradient(135deg,#67e8f9,#6ee7b7);-webkit-background-clip:text;-webkit-text-fill-color:transparent">365</span></div>
    <nav class="prerender-nav" aria-label="Policy links">${links || '<a href="/">Home</a> · <a href="/showcase">Features</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>'}</nav>
    <h1>${h1}</h1>
    ${innerHtml}
    <p style="margin-top:2rem;font-size:0.85rem">© 2026 KLIQ365 Inc. Content also loads in the interactive app after JavaScript.</p>
  </div>
</main>`;
}

function showcaseBody() {
  return wrapArticle({
    h1: 'The All-in-One Social Media Platform for Creators and Communities',
    navLinks: [
      ['/', 'Home'],
      ['/login', 'Log In'],
      ['/register', 'Get Started'],
      ['/blog', 'Blog'],
    ],
    innerHtml: `
      <p>KLIQ365 brings short-form video, live streaming, messaging, marketplace, gaming, and creator tools together in one social network. Built for creators, communities, and brands — shipping what works today, growing the rest with you.</p>
      <p>Your KLIQ365 profile is your social home: one place for posts, videos, live streams, marketplace content, communities, and creator growth tools.</p>
      <h2>Everything You Need</h2>
      <ul>
        <li><strong>Live Streaming</strong> — Go live and share with your audience. Multi-guest rooms and gifts are expanding.</li>
        <li><strong>Immersive Reels</strong> — Post and watch short-form video clips in Reels.</li>
        <li><strong>Messaging</strong> — Private DMs that sync across your devices, plus video calls.</li>
        <li><strong>Marketplace</strong> — Browse and list products — payments deepen as we grow.</li>
        <li><strong>Gaming Hub</strong> — Play chess and more with friends on the platform.</li>
        <li><strong>Creator Tools</strong> — Profile, analytics surfaces, and studio tools for growing your presence.</li>
      </ul>
      <h2>Why KLIQ365</h2>
      <p>The best features from every platform, made better — including live gifts, AI tools, and creator CRM.</p>
      <h2>Frequently Asked Questions</h2>
      <h3>What is KLIQ365?</h3>
      <p>KLIQ365 is an all-in-one social media platform for creators, communities, and brands.</p>
      <h3>Who should use KLIQ365?</h3>
      <p>Creators, community builders, and digital brands that want connected content, communication, and growth tools.</p>
      <h3>Does KLIQ365 support creator monetization tools?</h3>
      <p>Yes. KLIQ365 includes creator monetization tools designed to support long-term growth.</p>
      <p><a href="/register">Get Started</a> · <a href="/login">Log In</a> · <a href="/community-platform">Community Platform</a></p>
    `,
  });
}

function policyExtras() {
  return [
    {
      route: 'appeals',
      title: 'Appeals & Account Decisions · KLIQ365',
      description: 'Appeal content removals and account decisions on KLIQ365.',
      bodyHtml: wrapArticle({
        h1: 'Appeals & Account Decisions',
        innerHtml: `
          <p>At KLIQ365, we strive to enforce our <a href="/community">Community Standards</a> and <a href="/terms">Terms of Service</a> fairly and consistently. If you believe we made a mistake in removing your content or taking action on your account, you have the right to appeal our decision.</p>
          <h2>What You Can Appeal</h2>
          <ul>
            <li>Content removal (posts, comments, stories, or live streams)</li>
            <li>Account warnings or restrictions</li>
            <li>Temporary or permanent account suspension</li>
            <li>Feature restrictions</li>
          </ul>
          <h2>How to Submit an Appeal</h2>
          <p>Use in-app “Request Review” / “Appeal Decision”, or email <a href="mailto:appeals@kliq365.com">appeals@kliq365.com</a> with your username, the decision, and why you believe it was incorrect.</p>
          <h2>Review Timeline</h2>
          <p>We aim to review appeals within 7–10 business days. Complex cases may take longer.</p>
        `,
      }),
    },
    {
      route: 'accessibility',
      title: 'Accessibility · KLIQ365',
      description: 'KLIQ365 accessibility commitment, WCAG goals, and support contacts.',
      bodyHtml: wrapArticle({
        h1: 'Accessibility',
        innerHtml: `
          <p>KLIQ365 is committed to ensuring digital accessibility for people of all abilities. We strive to adhere to WCAG 2.1 Level AA and applicable accessibility laws including the ADA and Section 508.</p>
          <h2>Features</h2>
          <ul>
            <li>Screen reader support and semantic HTML / ARIA</li>
            <li>Keyboard navigation and visible focus</li>
            <li>Contrast, zoom, reduced motion, and theme options</li>
            <li>Support for captions and transcripts where provided</li>
          </ul>
          <p>Accessibility feedback: <a href="mailto:accessibility@kliq365.com">accessibility@kliq365.com</a></p>
        `,
      }),
    },
    {
      route: 'law-enforcement',
      title: 'Law Enforcement Guidelines · KLIQ365',
      description: 'How KLIQ365 handles lawful requests from law enforcement.',
      bodyHtml: wrapArticle({
        h1: 'Law Enforcement Guidelines',
        innerHtml: `
          <p>KLIQ365 protects user privacy while complying with valid legal requests. We require valid legal process, notify users when legally permitted, and challenge overly broad requests.</p>
          <h2>Request types</h2>
          <p>Subpoenas may compel basic subscriber information. Court orders and search warrants may compel additional records or content. Emergency disclosures may occur for imminent danger of death or serious injury.</p>
          <h2>Contact</h2>
          <p>Law enforcement: <a href="mailto:legal@kliq365.com">legal@kliq365.com</a>. Emergencies: <a href="mailto:emergency@kliq365.com">emergency@kliq365.com</a> with “EMERGENCY” in the subject.</p>
        `,
      }),
    },
    {
      route: 'your-privacy-rights',
      title: 'Your Privacy Rights · KLIQ365',
      description: 'GDPR and CCPA/CPRA rights for KLIQ365 users.',
      bodyHtml: wrapArticle({
        h1: 'Your Privacy Rights (GDPR &amp; CCPA)',
        innerHtml: `
          <p>This addendum supplements our <a href="/privacy">Privacy Policy</a> for EU/EEA (GDPR) and California (CCPA/CPRA) users.</p>
          <h2>GDPR</h2>
          <p>Rights include access, rectification, erasure, restriction, portability, objection, withdraw consent, and lodge a complaint with a supervisory authority.</p>
          <h2>CCPA/CPRA</h2>
          <p>Rights include know, delete, correct, opt-out of sale/sharing, limit sensitive PI, and non-discrimination.</p>
          <p>Contact <a href="mailto:privacy@kliq365.com">privacy@kliq365.com</a> or use Settings → Privacy → Your Privacy Rights.</p>
        `,
      }),
    },
    {
      route: 'privacy-addendum',
      title: 'Your Privacy Rights · KLIQ365',
      description: 'GDPR and CCPA/CPRA rights for KLIQ365 users.',
      bodyHtml: wrapArticle({
        h1: 'Your Privacy Rights (GDPR &amp; CCPA)',
        innerHtml: `
          <p>This addendum supplements our <a href="/privacy">Privacy Policy</a> for EU/EEA (GDPR) and California (CCPA/CPRA) users. See also <a href="/your-privacy-rights">/your-privacy-rights</a>.</p>
          <p>Contact <a href="mailto:privacy@kliq365.com">privacy@kliq365.com</a>.</p>
        `,
      }),
    },
  ];
}

function injectIntoTemplate(template, { title, description, route, bodyHtml }) {
  if (!bodyHtml || typeof bodyHtml !== 'string') {
    throw new Error(`Missing bodyHtml for route /${route}`);
  }
  const canonical = `${siteOrigin}/${route}`;
  let html = template;

  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeAttr(title)}</title>`);

  const metaBlock = `
  <meta name="description" content="${escapeAttr(description)}" />
  <link rel="canonical" href="${escapeAttr(canonical)}" />
  <meta property="og:title" content="${escapeAttr(title)}" />
  <meta property="og:description" content="${escapeAttr(description)}" />
  <meta property="og:url" content="${escapeAttr(canonical)}" />
  <meta name="twitter:card" content="summary_large_image" />`;

  if (/name=["']description["']/i.test(html)) {
    html = html.replace(
      /<meta\s+name=["']description["'][^>]*>/i,
      `<meta name="description" content="${escapeAttr(description)}" />`,
    );
  } else {
    html = html.replace(/<\/title>/i, `</title>${metaBlock}`);
  }

  if (!/<div id="root"[\s>]/i.test(html)) {
    throw new Error('dist/index.html missing #root — Vite build may have failed');
  }

  // Replace the entire #root element (handles nested empty #main child in the shell).
  html = html.replace(
    /<div id="root"[^>]*>[\s\S]*?<\/div>\s*<\/div>/i,
    `<div id="root">${bodyHtml}</div>`,
  );
  if (!html.includes('prerender-main')) {
    html = html.replace(
      /<div id="root"[^>]*>[\s\S]*?<\/div>/i,
      `<div id="root">${bodyHtml}</div>`,
    );
  }
  if (!html.includes('prerender-main')) {
    throw new Error(`Failed to inject prerender body for /${route}`);
  }

  // Drop a stray leftover closing div from the nested-shell replace if present.
  html = html.replace(
    /(<div id="root">[\s\S]*?<\/div>)\s*<\/div>\s*(<\/body>)/i,
    '$1\n$2',
  );

  return html;
}

function writePage(template, page) {
  const outDir = path.join(distDir, page.route);
  fs.mkdirSync(outDir, { recursive: true });
  const html = injectIntoTemplate(template, page);
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  console.log(`  ✓ /${page.route}`);
}

function main() {
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.error('Missing dist/index.html — run vite build first.');
    process.exit(1);
  }
  const template = fs.readFileSync(indexPath, 'utf8');
  const { PAGES, LEGAL_DOC_TITLE, LEGAL_META_DESCRIPTION } = loadLegalPagesFromSource();

  console.log('Prerendering crawlable marketing/policy HTML…');

  writePage(template, {
    route: 'showcase',
    title: 'All-in-One Social Media Platform for Creators and Communities | KLIQ365',
    description:
      'KLIQ365 is an all-in-one social media platform for creators, communities, live streaming, short-form video, messaging, marketplace, gaming, and monetization.',
    bodyHtml: showcaseBody(),
  });

  for (const [slug, page] of Object.entries(PAGES)) {
    writePage(template, {
      route: slug,
      title: LEGAL_DOC_TITLE[slug] || `${page.title} · KLIQ365`,
      description: LEGAL_META_DESCRIPTION[slug] || `${page.title} for KLIQ365.`,
      bodyHtml: wrapArticle({ h1: page.title, innerHtml: page.content }),
    });
  }

  for (const page of policyExtras()) {
    writePage(template, page);
  }

  console.log('Done. Static HTML is under dist/<route>/index.html');
}

main();
