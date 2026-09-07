/**
 * Legal and policy pages - Privacy, Terms, Community, Help, Careers.
 * KLIQ365 branding. Standalone frontend.
 */
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SEOEnhanced from '@/components/SEOEnhanced';

const KLIQ_STYLES = {
  accent: '#4f7cff',
  accentAlt: '#67e8f9',
  muted: '#9ca3af',
  bg: '#0a0a0f',
  card: 'rgba(20,20,31,0.8)',
  border: 'rgba(255,255,255,0.1)',
};

const PAGES = {
  privacy: {
    title: 'Privacy Policy',
    content: `
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Information We Collect</h2>
      <p>KLIQ365 collects information you provide when you create an account, post content, message friends, and use our features. This includes your name, email, profile photo, and any content you share. We also collect usage data to improve the platform.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">How We Use Your Information</h2>
      <p>We use your information to provide, personalize, and improve KLIQ365. This includes delivering your feed, enabling messaging, powering live streaming and reels, and showing relevant content. We do not sell your personal information to third parties.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Sharing & Disclosure</h2>
      <p>We share information only as needed to operate the service, comply with law, or protect users. Content you share publicly (posts, reels) is visible according to your privacy settings.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Your Rights</h2>
      <p>You can access, correct, or delete your data in Settings. You may export your data and manage cookie preferences. Contact us for any privacy requests.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Contact</h2>
      <p>Privacy questions? Email <a href="mailto:privacy@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">privacy@kliq365.com</a>.</p>
    `,
  },
  'consumer-health-privacy': {
    title: 'Consumer Health Privacy',
    content: `
      <p>KLIQ365 takes health-related privacy seriously. Health or wellness information you voluntarily share in posts, stories, live streams, comments, or messages is subject to the same account controls and safety tooling as other content, and we handle it with care under our Privacy Policy and applicable laws.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">What counts as health-related information</h2>
      <p>Examples include descriptions of symptoms, diagnoses, treatments, fitness goals, pregnancy, mental health, or similar topics. You choose whether to share these details; we do not require health data to use the core social features of KLIQ365.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">How we use and protect it</h2>
      <p>We use such information primarily to deliver the service you request—for example, displaying your post to the audience you select. We do not sell personal health information and we do not use it to target third-party advertising in a way that violates applicable consumer health privacy rules. Where regulations grant you additional rights (for example, access, correction, deletion, or limits on use), you may exercise them as described in our Privacy Policy and regional addenda.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Visibility and your choices</h2>
      <p>You control audience settings for each post, manage followers and blocks, and can delete content or your account subject to our Terms. Avoid sharing sensitive health information publicly if you are uncomfortable with others seeing it. For product questions or privacy requests, contact <a href="mailto:privacy@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">privacy@kliq365.com</a>.</p>
    `,
  },
  terms: {
    title: 'Terms of Service',
    content: `
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Acceptance</h2>
      <p>By using KLIQ365, you agree to these Terms. If you do not agree, do not use the service.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Account Terms</h2>
      <p>You must provide accurate information and keep your account secure. You are responsible for activity under your account. You must be at least 13 years old to use KLIQ365.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Acceptable Use</h2>
      <p>Use KLIQ365 responsibly. Do not post illegal, harmful, or abusive content. Follow our Community Standards. We may remove content or suspend accounts that violate these terms.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Your Content</h2>
      <p>You retain ownership of content you post. By posting, you grant KLIQ365 a license to use, display, and distribute it as needed to operate the service.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Limitation of Liability</h2>
      <p>KLIQ365 is provided "as is." We are not liable for indirect, incidental, or consequential damages. Our liability is limited to the extent permitted by law.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Contact</h2>
      <p>Questions? Email <a href="mailto:legal@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">legal@kliq365.com</a>.</p>
    `,
  },
  community: {
    title: 'Community Standards',
    content: `
      <p>KLIQ365 is a place to connect, create, and share. Our Community Standards help keep the platform safe and respectful for everyone.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Authenticity & Safety</h2>
      <p>Be yourself. Do not impersonate others or create misleading accounts. Protect your account and report suspicious activity.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Respect & Kindness</h2>
      <p>Treat others with respect. No bullying, harassment, hate speech, or threats. We welcome diverse voices and expect civil discourse.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Prohibited Content</h2>
      <p>Do not share content that is illegal, violent, sexually explicit, or that exploits minors. No spam, misinformation, or content that incites harm. Violations may result in content removal or account suspension.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Enforcement</h2>
      <p>We rely on community reports and automated systems to identify violations. We review reports and take action according to these standards.</p>

      <p class="mt-4">Help us build a positive community. Report violations via the in-app reporting tools or <a href="mailto:support@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">support@kliq365.com</a>.</p>
    `,
  },
  help: {
    title: 'Help Center',
    content: `
      <p>Welcome to the KLIQ365 Help Center. Find answers and get support.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Getting Started</h2>
      <p>Create an account, complete your profile, and start connecting. Follow friends to see their posts, go live to broadcast, or create reels for short-form video.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Account & Settings</h2>
      <p>Manage your profile, privacy, notifications, and security in Settings. You can control who sees your content and who can message you.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Features</h2>
      <p>KLIQ365 combines live streaming, reels, messaging, groups, marketplace, and games. Explore the app and use the in-app tips to learn each feature.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Report a Problem</h2>
      <p>Found a bug or have a question? Use the Help option in Settings or email <a href="mailto:support@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">support@kliq365.com</a>.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Resources</h2>
      <ul class="list-disc pl-6 mt-2 space-y-1">
        <li><a href="/privacy" class="underline" style="color: #67e8f9">Privacy Policy</a></li>
        <li><a href="/terms" class="underline" style="color: #67e8f9">Terms of Service</a></li>
        <li><a href="/community" class="underline" style="color: #67e8f9">Community Standards</a></li>
      </ul>
    `,
  },
  careers: {
    title: 'Careers at KLIQ365',
    content: `
      <p>Join the KLIQ365 team and help build the next generation of social connection.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Our Mission</h2>
      <p>We're creating an all-in-one platform that brings together the best of social media—live streaming, reels, messaging, groups, marketplace, and more—into one stunning experience.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Open Roles</h2>
      <p>We're always looking for talented people in engineering, product, design, marketing, and community. Check back for updates or send your resume to <a href="mailto:careers@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">careers@kliq365.com</a>.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Why KLIQ365?</h2>
      <p>Work on a product built for creators, communities, and brands. Collaborate with a friendly, driven team. Help shape the future of social connection.</p>

      <p class="mt-4">We're an equal opportunity employer. We celebrate diversity and are committed to an inclusive workplace.</p>
    `,
  },
  advertising: {
    title: 'Advertising',
    content: `
      <p>KLIQ365 offers advertising and partnership opportunities for brands, agencies, and eligible creators who want to reach people in a social environment that includes feeds, video, live experiences, and discovery surfaces subject to our policies and regional availability.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">What we offer</h2>
      <p>Depending on your goals and our product roadmap, options may include sponsored placements, branded content collaborations, live or short-form video sponsorships, and performance reporting. All campaigns must comply with our Community Standards, advertising policies, and applicable law—including rules on disclosures, prohibited products, and age-restricted content.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Brand safety and transparency</h2>
      <p>We aim to pair advertisers with suitable contexts and to give users clear controls and ad choices where required. Measurement may use aggregated or de-identified data as described in our Privacy Policy. We may update formats and eligibility criteria; when we do, we will document changes in our help or policy materials.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Get in touch</h2>
      <p>For media kits, availability by region, and next steps, email <a href="mailto:ads@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">ads@kliq365.com</a>. Include your company name, campaign objectives, and preferred timing so our team can respond efficiently.</p>
    `,
  },
  'ad-choices': {
    title: 'Ad Choices',
    content: `
      <p>KLIQ365 may show ads in some areas of the product. This page explains how you can influence what you see and how to learn more about interest-based advertising where it applies.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Ad preferences</h2>
      <p>In the app or on the web, open Settings and look for Ad preferences (or similar). There you can limit certain uses of activity information for ads, adjust topics you prefer not to see, and review disclosures required in your region. Options vary by device, account type, and local regulations.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Industry tools</h2>
      <p>Where applicable, you may also use industry opt-out tools for cross-app or cross-site interest-based advertising on mobile or web browsers. Those tools are operated by third parties; follow their instructions and keep your app and OS updated for best results.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Non-discrimination</h2>
      <p>We do not discriminate against you for exercising privacy rights related to advertising as required by law. If you have questions, contact <a href="mailto:privacy@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">privacy@kliq365.com</a> or use the in-app Help flow.</p>
    `,
  },
  cookies: {
    title: 'Cookies',
    content: `
      <p>KLIQ365 uses cookies, local storage, pixels, and similar technologies to keep you signed in, remember preferences, protect against abuse, measure performance, and—where allowed—show more relevant content or ads. This page summarizes how and where you can control these technologies.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Types of technologies</h2>
      <p><strong>Essential:</strong> required for security, load balancing, session management, and fraud prevention. <strong>Functional:</strong> remember choices such as language or layout. <strong>Analytics:</strong> help us understand feature usage in aggregate. <strong>Advertising:</strong> may support measurement or relevance where enabled and permitted.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Managing preferences</h2>
      <p>You can block or delete cookies through your browser settings; blocking essential cookies may limit sign-in or security features. In-product controls under Privacy or Cookies may offer toggles where we provide them. Mobile operating systems also provide tracking and advertising controls that apply at the device level.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Updates</h2>
      <p>We may update this notice when our practices or partners change. Continued use of KLIQ365 after updates means you acknowledge the revised description. For details on personal data, see our <a href="/privacy" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Privacy Policy</a>.</p>
    `,
  },
  copyright: {
    title: 'Copyright & DMCA Policy',
    content: `
      <p>KLIQ365 respects the intellectual property rights of others and expects our users to do the same. We respond to notices of alleged copyright infringement under the U.S. Digital Millennium Copyright Act (DMCA) and similar laws.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Filing a DMCA Takedown Notice</h2>
      <p>If you believe that content on KLIQ365 infringes your copyright, please send a written notice to our designated agent. Your notice must include:</p>
      <ul class="list-disc pl-6 mt-2 space-y-1">
        <li>Identification of the copyrighted work you claim has been infringed</li>
        <li>Identification of the material that you claim is infringing and where it is located on our service (e.g. URL or description)</li>
        <li>Your contact information (name, address, telephone number, email)</li>
        <li>A statement that you have a good-faith belief that use of the material is not authorized by the copyright owner</li>
        <li>A statement, under penalty of perjury, that the information in the notice is accurate and that you are authorized to act on behalf of the copyright owner</li>
        <li>Your physical or electronic signature</li>
      </ul>
      <p class="mt-4"><strong>Designated agent for DMCA notices:</strong></p>
      <p>KLIQ365 Copyright Agent<br />
      Email: <a href="mailto:dmca@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">dmca@kliq365.com</a><br />
      Subject line: DMCA Takedown Notice</p>
      <p class="mt-2">We may forward the notice and your contact information to the user who posted the content. We reserve the right to remove content and to terminate accounts of repeat infringers.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Counter-Notice</h2>
      <p>If you believe your content was removed in error, you may send a counter-notice to our designated agent. It must include:</p>
      <ul class="list-disc pl-6 mt-2 space-y-1">
        <li>Identification of the material that was removed and where it appeared before removal</li>
        <li>Your name, address, telephone number, and email</li>
        <li>A statement under penalty of perjury that you have a good-faith belief the material was removed due to mistake or misidentification</li>
        <li>Consent to the jurisdiction of the federal court in your district (or if outside the U.S., any judicial district in which we may be found)</li>
        <li>Your physical or electronic signature</li>
      </ul>
      <p class="mt-4">If we receive a valid counter-notice, we may restore the content unless the original claimant files a court action. We may provide copies of notices and counter-notices to third parties.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Repeat Infringement</h2>
      <p>We may terminate accounts of users who are determined to be repeat infringers. We also reserve the right to remove content and take other action without prior notice when we believe in good faith that it is necessary to prevent or stop infringement.</p>

      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Contact</h2>
      <p>For copyright questions (other than DMCA notices), contact <a href="mailto:legal@kliq365.com" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">legal@kliq365.com</a>.</p>
    `,
  },
  more: {
    title: 'More',
    content: `
      <p>This hub lists key policies, safety resources, and company information for KLIQ365. Use it when you need a quick path to legal terms, privacy choices, creator and community rules, or support channels.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Policies &amp; legal</h2>
      <p>Our <a href="/privacy" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Privacy Policy</a> explains what we collect and why. The <a href="/terms" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Terms of Service</a> govern use of the platform. <a href="/community" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Community Standards</a> describe acceptable behavior; <a href="/copyright" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Copyright/DMCA</a> covers intellectual property notices. <a href="/cookies" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Cookies</a> describes technologies we use, and <a href="/consumer-health-privacy" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Consumer Health Privacy</a> addresses optional health-related sharing.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Safety, rights &amp; access</h2>
      <p>If you disagree with an enforcement decision, see <a href="/appeals" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Appeals</a>. Users in certain regions can review <a href="/your-privacy-rights" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Your Privacy Rights (GDPR &amp; CCPA)</a>. Our <a href="/accessibility" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Accessibility</a> statement describes inclusion efforts. Law enforcement professionals should read <a href="/law-enforcement" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Law Enforcement Guidelines</a> for request formats. To confirm you are on the real KLIQ365 site, see <a href="/official" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Official KLIQ365</a>.</p>
      <h2 class="text-xl font-semibold mt-6 mb-2" style="color: ${KLIQ_STYLES.accent}">Help &amp; company</h2>
      <p>Product how-tos and troubleshooting live in the <a href="/help" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Help Center</a>. Interested in joining the team? Visit <a href="/careers" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Careers</a>. Brands can explore <a href="/advertising" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Advertising</a> and <a href="/ad-choices" class="underline" style="color: ${KLIQ_STYLES.accentAlt}">Ad Choices</a>.</p>
    `,
  },
};

/** Short titles for SERP pixel limits (~≤600px); topic first, then brand. */
const LEGAL_DOC_TITLE = {
  privacy: 'Privacy · KLIQ365',
  'consumer-health-privacy': 'Health privacy · KLIQ365',
  terms: 'Terms · KLIQ365',
  community: 'Community · KLIQ365',
  help: 'Help · KLIQ365',
  careers: 'Careers · KLIQ365',
  advertising: 'Advertising · KLIQ365',
  'ad-choices': 'Ad choices · KLIQ365',
  cookies: 'Cookies · KLIQ365',
  copyright: 'Copyright · KLIQ365',
  more: 'Legal · KLIQ365',
};

function legalDocTitle(slug) {
  return LEGAL_DOC_TITLE[slug] || 'Policies · KLIQ365';
}

/** Short meta descriptions (pixel-safe in SERPs); lead with topic. */
const LEGAL_META_DESCRIPTION = {
  privacy: 'KLIQ365 Privacy Policy: data we collect, use, share & your rights.',
  'consumer-health-privacy': 'Health data you share on KLIQ365: use, rights & controls.',
  terms: 'KLIQ365 Terms: accounts, content rules, liability & governing law.',
  community: 'Community rules: safety, respect, enforcement & reports.',
  help: 'KLIQ365 Help: get started, settings, features & support.',
  careers: 'Careers at KLIQ365: roles, culture & how to apply.',
  advertising: 'Ads on KLIQ365: formats, policies & contact.',
  'ad-choices': 'Ad settings: preferences & opt-outs on KLIQ365.',
  cookies: 'Cookies on KLIQ365: types, purposes & controls.',
  copyright: 'DMCA & copyright: notices, counter-notices & agent.',
  more: 'Legal hub: policies, safety, privacy & company links.',
};

function legalMetaDescription(slug) {
  return LEGAL_META_DESCRIPTION[slug] || 'KLIQ365 policies & help.';
}

export default function LegalPage({ slug }) {
  const page = PAGES[slug] || { title: 'Page', content: '<p>Content coming soon.</p>' };
  const docTitle = legalDocTitle(slug);

  return (
    <div
      className="min-h-screen p-6"
      style={{
        background: KLIQ_STYLES.bg,
        color: 'white',
        fontFamily: 'Outfit, system-ui, sans-serif',
      }}
    >
      <SEOEnhanced
        title={docTitle}
        description={legalMetaDescription(slug)}
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <div className="max-w-2xl mx-auto">
        <Link to="/">
          <Button
            variant="ghost"
            className="mb-6 -ml-2 text-gray-400 hover:text-white hover:bg-white/5"
            style={{ color: KLIQ_STYLES.muted }}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>
        <div className="flex items-center gap-3 mb-6">
          <img src="/kliq365_logo.png" alt="KLIQ365" className="w-10 h-10 rounded-full object-cover" />
          <div className="text-lg font-bold">
            <span style={{ color: '#4f7cff' }}>KL</span>
            <span style={{ color: '#8b5cf6' }}>IQ</span>
            <span style={{ background: 'linear-gradient(135deg, #67e8f9, #6ee7b7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>365</span>
          </div>
        </div>
        <h1 className="text-2xl font-bold mb-4" style={{ color: 'white' }}>
          {page.title}
        </h1>
        <div
          className="prose prose-invert max-w-none text-gray-400 leading-relaxed"
          style={{ color: KLIQ_STYLES.muted }}
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
        <p className="mt-8 text-sm" style={{ color: KLIQ_STYLES.muted }}>
          Last updated: {new Date().toLocaleDateString()}
        </p>
        <p className="mt-2 text-sm" style={{ color: KLIQ_STYLES.muted }}>
          © 2026 KLIQ365 Inc. All rights reserved.
        </p>
      </div>
    </div>
  );
}
