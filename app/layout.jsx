import './globals.css';
import { truncateMetaDescription } from '../src/utils/seoMeta.js';

/** Disable static pre-rendering so the SPA (BrowserRouter, QueryClient, etc.) only runs on the client. */
export const dynamic = 'force-dynamic';

export const viewport = {
  themeColor: '#6366f1',
};

const siteDescription = truncateMetaDescription(
  'KLIQ365: feed, live & video in one app. Join free.'
);

export const metadata = {
  title: 'Kliq365 - The World\'s Most Advanced Social Platform | kliq365.com',
  description: siteDescription,
  keywords: 'social media, social platform, kliq365, connect, share, photos, videos, live streaming, stories, reels',
  authors: [{ name: 'Kliq365' }],
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    url: 'https://kliq365.com/',
    title: 'Kliq365 - The World\'s Most Advanced Social Platform',
    description: siteDescription,
    images: [{ url: 'https://kliq365.com/kliq365_logo.png', width: 512, height: 512 }],
    siteName: 'KLIQ365',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kliq365 - The World\'s Most Advanced Social Platform',
    description: siteDescription,
    images: ['https://kliq365.com/kliq365_logo.png'],
  },
  icons: {
    icon: '/favicon.png',
    apple: '/kliq365_logo.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="canonical" href="https://kliq365.com/" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
