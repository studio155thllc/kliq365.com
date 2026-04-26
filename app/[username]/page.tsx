import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ShareProfileButton from '../../components/ShareProfileButton';
import FallbackImage from '../../components/FallbackImage';
import { getPublicProfile } from '../lib/getPublicProfile';

type Params = { username: string };

function normalizeUsername(raw: string) {
  return (raw || '').trim().replace(/^@/, '');
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const username = normalizeUsername(params.username);
  const profile = await getPublicProfile(username);

  if (!profile || !profile.isPublic) {
    return { title: 'Profile not found · KLIQ365', robots: { index: false, follow: false } };
  }

  const canonical = `https://kliq365.com/@${profile.username}`;
  const title = `${profile.displayName} (@${profile.username}) on KLIQ365`;
  const description = `Follow ${profile.displayName} on KLIQ365 for posts, videos, live streams, marketplace content, and community updates.`;

  return {
    title,
    description,
    alternates: { canonical },
    robots: profile.isIndexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'profile',
      images: [{ url: profile.coverImageUrl || profile.avatarUrl }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [profile.coverImageUrl || profile.avatarUrl],
    },
  };
}

export default async function PublicProfilePage({ params }: { params: Params }) {
  const username = normalizeUsername(params.username);
  const profile = await getPublicProfile(username);

  if (!profile || !profile.isPublic) notFound();

  const profileUrl = `https://kliq365.com/@${profile.username}`;

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: profile.displayName,
            alternateName: `@${profile.username}`,
            description: profile.bio,
            image: profile.avatarUrl,
            url: profileUrl,
          }),
        }}
      />

      <section className="relative">
        <FallbackImage
          src={profile.coverImageUrl}
          fallbackSrc="/kliq365_mascot.png"
          alt={`${profile.displayName} cover image`}
          className="h-44 w-full object-cover md:h-64"
          loading="eager"
        />
        <div className="mx-auto max-w-5xl px-4 pb-10 md:px-6">
          <div className="-mt-12 flex flex-col gap-4 md:-mt-14 md:flex-row md:items-end md:justify-between">
            <div className="flex items-end gap-4">
              <FallbackImage
                src={profile.avatarUrl}
                fallbackSrc="/kliq365_logo.png"
                alt={`${profile.displayName} avatar`}
                className="h-20 w-20 rounded-full border-4 border-[#0a0a0f] object-cover md:h-24 md:w-24"
              />
              <div>
                <h1 className="text-2xl font-extrabold md:text-3xl">{profile.displayName}</h1>
                <p className="text-cyan-300">@{profile.username}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 px-4 py-2 font-semibold">Follow</button>
              <button className="rounded-xl border border-white/20 px-4 py-2 font-semibold">Message</button>
              <ShareProfileButton profileUrl={profileUrl} displayName={profile.displayName} />
            </div>
          </div>

          <p className="mt-5 max-w-3xl leading-7 text-slate-300 md:leading-8">{profile.bio}</p>
          {profile.location ? <p className="mt-2 text-sm text-slate-400">Location: {profile.location}</p> : null}
          <p className="mt-3 text-sm text-slate-400">{profile.followersCount.toLocaleString()} followers</p>
          <p className="mt-2 text-sm text-emerald-300">{profile.liveStatus === 'live' ? 'Live now' : 'Offline'}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            {profile.categories.map((category) => (
              <span key={category} className="rounded-full border border-cyan-300/40 px-3 py-1 text-xs text-cyan-200">
                {category}
              </span>
            ))}
          </div>

          <section className="mt-10">
            <h2 className="text-2xl font-bold">Featured Posts</h2>
            {profile.posts.length > 0 ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {profile.posts.map((post) => (
                  <article key={post.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <h3 className="font-semibold">{post.title}</h3>
                    <p className="mt-2 text-sm text-slate-300">{post.excerpt}</p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-white/20 bg-white/5 p-5 text-sm text-slate-300">
                No featured posts yet. Check back soon for creator updates.
              </div>
            )}
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-bold">Short Videos</h2>
            {profile.videos.length > 0 ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {profile.videos.map((video) => (
                  <article key={video.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <h3 className="font-semibold">{video.title}</h3>
                    <p className="mt-2 text-sm text-slate-300">Duration: {video.duration}</p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-white/20 bg-white/5 p-5 text-sm text-slate-300">
                No videos published yet. Follow this profile for future uploads.
              </div>
            )}
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-bold">Marketplace Items</h2>
            {profile.marketplaceItems.length > 0 ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {profile.marketplaceItems.map((item) => (
                  <article key={item.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-300">{item.price}</p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-white/20 bg-white/5 p-5 text-sm text-slate-300">
                No marketplace items listed yet.
              </div>
            )}
          </section>

          <section className="mt-10 rounded-2xl border border-indigo-300/30 bg-indigo-500/10 p-6">
            <h2 className="text-2xl font-bold">Join KLIQ365</h2>
            <p className="mt-3 text-slate-300">
              Create your profile and connect through posts, videos, live streams, marketplaces, and communities.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/register" className="rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 px-5 py-2.5 font-semibold">
                Create Your Free Profile
              </Link>
              <Link href="/showcase" className="rounded-xl border border-white/20 px-5 py-2.5 font-semibold">
                Explore Features
              </Link>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
