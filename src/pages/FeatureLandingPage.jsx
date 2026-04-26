import { Link } from 'react-router-dom';
import SEOEnhanced from '@/components/SEOEnhanced';
import { featurePages, standardSections } from '@/content/seoPages';

const FEATURE_LINKS = [
  '/live-streaming-platform',
  '/short-form-video-platform',
  '/social-media-marketplace',
  '/creator-tools',
  '/social-gaming-platform',
  '/community-platform',
  '/messaging-platform',
  '/creator-monetization-platform',
];

export default function FeatureLandingPage({ slug }) {
  const page = featurePages[slug];
  if (!page) return null;

  const sections = standardSections(page.h1.replace('Platform', '').trim());

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white">
      <SEOEnhanced
        title={page.title}
        description={page.description}
        keywords="all-in-one social media platform, creator social network, social media platform for creators, live streaming social platform, short-form video platform, social marketplace, creator monetization tools, online community platform, new social media platform"
        breadcrumbItems={[
          { name: 'Home', path: '/' },
          { name: page.h1, path: `/${slug}` },
        ]}
        schemaObjects={[
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'Who is KLIQ365 built for?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'KLIQ365 is built for creators, communities, and brands seeking an all-in-one social media platform.',
                },
              },
              {
                '@type': 'Question',
                name: 'Does KLIQ365 include creator monetization tools?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Yes. KLIQ365 includes creator monetization tools alongside live streaming, messaging, and short-form video.',
                },
              },
            ],
          },
        ]}
      />
      <section className="mx-auto max-w-5xl px-6 py-16 md:py-20">
        <p className="text-sm text-cyan-300">KLIQ365 Feature Guide</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight md:text-5xl">{page.h1}</h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-300">{page.intro}</p>

        {sections.map((section) => (
          <article key={section.title} className="mt-12 rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8">
            <h2 className="text-2xl font-bold">{section.title}</h2>
            {section.paragraphs.map((p) => (
              <p key={p} className="mt-4 leading-8 text-slate-300">
                {p}
              </p>
            ))}
          </article>
        ))}

        <article className="mt-12 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-6 md:p-8">
          <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
          <h3 className="mt-6 text-xl font-semibold">Who is KLIQ365 built for?</h3>
          <p className="mt-3 text-slate-300">
            KLIQ365 is built for creators, communities, and brands that want a professional all-in-one social media
            platform with content, communication, and growth tools in one place.
          </p>
          <h3 className="mt-6 text-xl font-semibold">Can this support creator monetization goals?</h3>
          <p className="mt-3 text-slate-300">
            Yes. KLIQ365 includes creator monetization tools and engagement surfaces designed to help creators build
            sustainable audience relationships.
          </p>
        </article>

        <section className="mt-12">
          <h2 className="text-2xl font-bold">Explore More Features</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {FEATURE_LINKS.filter((path) => path !== `/${slug}`).map((path) => (
              <Link key={path} to={path} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-cyan-200 hover:bg-white/10">
                {path.replaceAll('-', ' ').replace('/', '')}
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link to="/register" className="rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 font-semibold">
            Get Started
          </Link>
          <Link to="/showcase" className="rounded-xl border border-white/20 px-6 py-3 font-semibold">
            Explore Features
          </Link>
          <Link to="/community-platform" className="rounded-xl border border-white/20 px-6 py-3 font-semibold">
            Join the Community
          </Link>
        </div>
      </section>
    </main>
  );
}
