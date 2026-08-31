import { Suspense } from 'react';
import { lazyWithRetry as lazy } from '@/lib/lazyWithRetry';

const StudioPage = lazy(() => import('@/pages/StudioPage'));
const KliqTubePage = lazy(() => import('@/pages/KliqTubePage'));
const CollectionsPage = lazy(() => import('@/pages/CollectionsPage'));
const DatingPage = lazy(() => import('@/pages/DatingPage'));
const KliqRadioPage = lazy(() => import('@/pages/KliqRadioPage'));
const KliqProPage = lazy(() => import('@/pages/KliqProPage'));
const GamesHub = lazy(() => import('@/pages/GamesHub'));

const TAB_COMPONENTS = {
  studio: StudioPage,
  kliqtube: KliqTubePage,
  collections: CollectionsPage,
  dating: DatingPage,
  radio: KliqRadioPage,
  'kliq-pro': KliqProPage,
  gaming: GamesHub,
};

function PanelFallback() {
  return (
    <div className="py-16 text-center text-sm text-white/50" role="status">
      Loading…
    </div>
  );
}

/** Renders a product page inside the app shell (sidebar / bottom nav stay put). */
export default function ShellProductPanel({ tab }) {
  const Component = TAB_COMPONENTS[tab];
  if (!Component) return null;
  return (
    <Suspense fallback={<PanelFallback />}>
      <Component embedded />
    </Suspense>
  );
}
