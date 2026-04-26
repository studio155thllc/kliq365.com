import { Link } from 'react-router-dom';
import SEOEnhanced from '@/components/SEOEnhanced';
import { blogPosts } from '@/content/seoPages';

export default function BlogIndexPage() {
  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white">
      <SEOEnhanced
        title="KLIQ365 Blog · Creator Growth, Community, and Social Strategy"
        description="Read practical KLIQ365 blog guides on creator growth, social strategy, monetization, and building engaged communities."
        breadcrumbItems={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]}
      />
      <section className="mx-auto max-w-5xl px-6 py-16">
        <p className="text-sm text-cyan-300">KLIQ365 Blog</p>
        <h1 className="mt-3 text-4xl font-extrabold md:text-5xl">Insights for Creators, Communities, and Brands</h1>
        <p className="mt-6 text-lg leading-8 text-slate-300">
          The KLIQ365 blog shares practical guidance on growth, content strategy, creator monetization tools, and
          community building on a modern all-in-one social media platform.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {Object.entries(blogPosts).map(([slug, post]) => (
            <article key={slug} className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h2 className="text-xl font-bold leading-8">{post.title}</h2>
              <p className="mt-3 text-slate-300">{post.description}</p>
              <Link to={`/blog/${slug}`} className="mt-5 inline-block text-cyan-300 hover:underline">
                Read article
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
