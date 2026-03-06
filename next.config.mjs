/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Use existing src/ for app and components (no separate src/app required; app lives in src/app)
  transpilePackages: [],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com', pathname: '/**' },
      { protocol: 'https', hostname: 'kliq365.com', pathname: '/**' },
    ],
  },
  // Keep API proxy or env for backend; frontend calls backend via env in browser
  async rewrites() {
    return [];
  },
};

export default nextConfig;
