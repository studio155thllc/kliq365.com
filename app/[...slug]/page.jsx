import dynamic from 'next/dynamic';

/** Never run the SPA on the server — avoids Router/QueryClient/Helmet during prerender. */
const ClientOnlyApp = dynamic(() => import('../ClientOnlyApp'), { ssr: false });

export const dynamic = 'force-dynamic';

export default function CatchAllPage() {
  return <ClientOnlyApp />;
}

