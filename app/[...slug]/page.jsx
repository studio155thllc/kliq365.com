import dynamicImport from 'next/dynamic';

/** Never run the SPA on the server — avoids Router/QueryClient/Helmet during prerender. */
const ClientOnlyApp = dynamicImport(() => import('../ClientOnlyApp'), { ssr: false });

export const dynamic = 'force-dynamic';

export default function CatchAllPage() {
  return <ClientOnlyApp />;
}

