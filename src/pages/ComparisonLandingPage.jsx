import { Link } from 'react-router-dom';
import SEOEnhanced from '@/components/SEOEnhanced';
import { comparisonPages } from '@/content/seoPages';

const rows = [
  ['Unified creator tools', 'Yes', 'Varies by platform'],
  ['Messaging + community + content in one flow', 'Yes', 'Often fragmented'],
  ['Live + short-form + social marketplace', 'Yes', 'Usually split'],
  ['Built for creators, communities, and brands', 'Yes', 'Depends on use case'],
];

export default function ComparisonLandingPage({ slug }) {
  const platform = comparisonPages[slug];
  if (!platform) return null;

  const title = `KLIQ365: A New Alternative for ${platform} Users`;
  const description = `Compare social experiences and discover how KLIQ365 offers a broader all-in-one social media platform for creators and communities.`;

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white">
      <SEOEnhanced
        title={title}
        description={description}
        breadcrumbItems={[
          { name: 'Home', path: '/' },
          { name: 'Compare', path: '/showcase#comparison' },
          { name: `${platform} Alternative`, path: `/${slug}` },
        ]}
      />
      <section className="mx-auto max-w-5xl px-6 py-16">
        <p className="text-sm text-cyan-300">Comparison Guide</p>
        <h1 className="mt-3 text-4xl font-extrabold md:text-5xl">{title}</h1>
        <p className="mt-6 text-lg leading-8 text-slate-300">
          Many users appreciate what {platform}-style social experiences do well: fast content discovery, visual storytelling,
          and direct creator-audience engagement. KLIQ365 is inspired by the most popular social experiences and brings
          multiple creator and community tools into one unified platform.
        </p>

        <h2 className="mt-12 text-2xl font-bold">What users value most</h2>
        <p className="mt-4 leading-8 text-slate-300">
          Users care about authentic interaction, easy publishing, and reliable discovery. They also want fewer handoffs
          between apps when moving from content to conversation to conversion. KLIQ365 is built around that reality.
        </p>

        <h2 className="mt-12 text-2xl font-bold">Feature comparison overview</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
          <table className="min-w-[680px] w-full text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-4 py-3">Capability</th>
                <th className="px-4 py-3">KLIQ365</th>
                <th className="px-4 py-3">{platform}-type experience</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[0]} className="border-b border-white/10">
                  <td className="px-4 py-3">{r[0]}</td>
                  <td className="px-4 py-3 text-emerald-300">{r[1]}</td>
                  <td className="px-4 py-3 text-slate-300">{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mt-12 text-2xl font-bold">Why this matters for growth</h2>
        <p className="mt-4 leading-8 text-slate-300">
          When creators and brands can create, engage, and monetize from one platform, they reduce complexity and keep
          momentum. KLIQ365 supports this through integrated live streaming, short-form video, messaging, social marketplace,
          and creator monetization tools.
        </p>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link to="/register" className="rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 font-semibold">
            Get Started
          </Link>
          <Link to="/showcase" className="rounded-xl border border-white/20 px-6 py-3 font-semibold">
            Explore Features
          </Link>
          <Link to="/blog" className="rounded-xl border border-white/20 px-6 py-3 font-semibold">
            Read the Blog
          </Link>
        </div>
      </section>
    </main>
  );
}
