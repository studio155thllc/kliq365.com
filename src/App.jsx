import { useState, useEffect, Suspense } from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { useSyncStore } from './store/syncStore';
import { prefetchAgoraRtc } from '@/lib/agoraLazy';
import { markSessionReady } from '@/lib/markSessionReady';
import { lazyWithRetry as lazy } from '@/lib/lazyWithRetry';
import {
  COMPARISON_LANDING_SLUGS,
  FEATURE_LANDING_SLUGS,
  LEGAL_PATHS,
  isAuthRequiredProductPath,
} from '../shared/spaRouteRegistry.js';
import { getAuthToken } from '@/lib/authToken';
import { authPathWithNext } from '@/lib/safeReturnUrl';

/** Public profile pages can be viewed without an account (share links). */
function isPublicProfilePath(pathname) {
  return /^\/user\/[^/]+\/?$/.test(pathname || '');
}

const DesktopApp = lazy(() => import('./components/DesktopApp'));
const MobileApp = lazy(() => import('./components/MobileApp'));
const Showcase = lazy(() => import('./pages/Showcase'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const AdminExport = lazy(() => import('./pages/AdminExport'));
const AdminAgents = lazy(() => import('./pages/AdminAgents'));
const LiveStreamRoom = lazy(() => import('./components/live/LiveStreamRoom'));
const GroupRoom = lazy(() => import('./components/groups/GroupRoom'));
const ChessGame = lazy(() => import('./components/games/ChessGame'));
const GamePlayPage = lazy(() => import('./pages/games/GamePlayPage'));
const PLAYABLE_GAME_SLUGS = ['poker', 'puzzles', 'fortnite', 'valorant', 'minecraft'];
const StudioMusicPage = lazy(() => import('./pages/StudioMusicPage'));
const StudioSectionPage = lazy(() => import('./pages/StudioSectionPage'));
const VideoCallRoom = lazy(() => import('./components/video/VideoCallRoom.jsx'));
const StartCallPage = lazy(() => import('./pages/StartCallPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const Privacy = lazy(() => import('./pages/Privacy'));
const AppealsPage = lazy(() => import('./pages/AppealsPage'));
const PrivacyAddendumPage = lazy(() => import('./pages/PrivacyAddendumPage'));
const LawEnforcementPage = lazy(() => import('./pages/LawEnforcementPage'));
const FeatureLandingPage = lazy(() => import('./pages/FeatureLandingPage'));
const ComparisonLandingPage = lazy(() => import('./pages/ComparisonLandingPage'));
const BlogIndexPage = lazy(() => import('./pages/BlogIndexPage'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'));
const OfficialBrandPage = lazy(() => import('./pages/OfficialBrandPage'));
const TrustCenterPage = lazy(() => import('./pages/TrustCenterPage'));
const AdminSecurityCenter = lazy(() => import('./pages/AdminSecurityCenter'));
const KliqStoriesPage = lazy(() => import('./kliq365/KliqStoriesPage'));
const KliqCommunitiesPage = lazy(() => import('./kliq365/KliqCommunitiesPage'));
const KliqApp = lazy(() => import('./kliqapp/components/KliqApp').then((m) => ({ default: m.KliqApp })));

const ENTERED_KEY = 'kliq365-has-entered';

/**
 * True when this device has a JWT (remembered localStorage or session-only).
 * Password is required after logout.
 */
function hasPersistedRealSession() {
  try {
    return !!getAuthToken();
  } catch (_) {
    return false;
  }
}

/** Load AccessibilityPage only on the client so Next.js SSR never runs its bundle (avoids "window is not defined"). */
function AccessibilityRoute() {
  const [Page, setPage] = useState(null);
  useEffect(() => {
    import('./pages/AccessibilityPage').then((m) => setPage(() => m.default));
  }, []);
  if (!Page) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  return <Page />;
}

function App() {
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });
  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window === 'undefined') return false;
    // Only a real JWT unlocks the product app — marketing Showcase is for everyone else.
    return hasPersistedRealSession();
  });

  // Re-check when the route OR session identity changes (e.g. hydrate 401 → guest).
  const sessionUserId = useSyncStore((s) => s.user?.id);

  // Showcase = ads / onboarding only. Accounts with a JWT never stay on marketing.
  // Guests who soft-gated into the app previously get cleared back to Showcase.
  useEffect(() => {
    const authed = hasPersistedRealSession();
    if (authed) {
      try {
        localStorage.setItem(ENTERED_KEY, 'true');
      } catch (_) {
        /* ignore */
      }
      setHasEntered(true);
      markSessionReady();
      return;
    }
    try {
      localStorage.removeItem(ENTERED_KEY);
    } catch (_) {
      /* ignore */
    }
    setHasEntered(false);
  }, [location.pathname, sessionUserId]);

  // Drop seed/community identities left in sync storage without a JWT.
  useEffect(() => {
    const ensure = useSyncStore.getState().ensureSessionIntegrity;
    if (typeof ensure === 'function') ensure();
  }, []);

  // Load Agora only on live/call/group video routes — never on home (saves ~390KB JS).
  useEffect(() => {
    const path = location.pathname || '';
    if (
      /^\/live(\/|$)/.test(path) ||
      /^\/call(\/|$)/.test(path) ||
      /^\/groups\/room(\/|$)/.test(path)
    ) {
      prefetchAgoraRtc();
    }
  }, [location.pathname]);

  useEffect(() => {
    let resizeTimeout;
    const checkMobile = () => {
      // Debounce resize to prevent rapid switching during animations
      // Increased timeout to ensure components fully mount/unmount
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        const newIsMobile = window.innerWidth < 768;
        // Only update if actually changed to prevent unnecessary remounts
        setIsMobile((prev) => {
          if (prev !== newIsMobile) {
            return newIsMobile;
          }
          return prev;
        });
      }, 300); // Increased from 150ms to 300ms for more stable switching
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    // Auth hydrate only — feed/users come from RemoteDataBridge (React Query, deduped).
    const hydrate = useSyncStore.getState().hydrateSessionFromToken;
    if (typeof hydrate === 'function') {
      Promise.resolve(hydrate()).catch(() => {});
    }

    return () => {
      clearTimeout(resizeTimeout);
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const onEnterApp = () => {
    localStorage.setItem(ENTERED_KEY, 'true');
    setHasEntered(true);
    markSessionReady();
  };

  const forceShowcase = typeof window !== 'undefined' && (
    new URLSearchParams(window.location.search).get('showcase') === '1' ||
    new URLSearchParams(window.location.search).get('view') === 'showcase'
  );

  const PageFallback = () => (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
      <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const featureSlugs = new Set(FEATURE_LANDING_SLUGS);

  const comparisonSlugs = new Set(COMPARISON_LANDING_SLUGS);

  // Add key prop to Suspense boundaries so React properly tracks route changes
  // This prevents removeChild errors when switching routes during animations
  if (location.pathname === '/login') {
    return (
      <Suspense key="login" fallback={<PageFallback />}>
        <Login onLoginSuccess={onEnterApp} />
      </Suspense>
    );
  }
  if (location.pathname === '/register') {
    return (
      <Suspense key="register" fallback={<PageFallback />}>
        <Register onRegisterSuccess={onEnterApp} />
      </Suspense>
    );
  }
  if (location.pathname === '/forgot-password') {
    return (
      <Suspense key="forgot-password" fallback={<PageFallback />}>
        <ForgotPassword />
      </Suspense>
    );
  }
  if (location.pathname === '/reset-password') {
    return (
      <Suspense key="reset-password" fallback={<PageFallback />}>
        <ResetPassword />
      </Suspense>
    );
  }
  if (location.pathname === '/admin/export' && hasEntered) {
    return (
      <Suspense key="admin-export" fallback={<PageFallback />}>
        <AdminExport />
      </Suspense>
    );
  }
  if (location.pathname === '/admin/agents' && hasEntered) {
    return (
      <Suspense key="admin-agents" fallback={<PageFallback />}>
        <AdminAgents />
      </Suspense>
    );
  }
  if (location.pathname === '/admin/security' && hasEntered) {
    return (
      <Suspense key="admin-security" fallback={<PageFallback />}>
        <AdminSecurityCenter />
      </Suspense>
    );
  }
  if (location.pathname === '/kliq-stories') {
    return (
      <Suspense key="kliq-stories" fallback={<PageFallback />}>
        <KliqStoriesPage />
      </Suspense>
    );
  }
  if (location.pathname === '/kliq-communities') {
    return (
      <Suspense key="kliq-communities" fallback={<PageFallback />}>
        <KliqCommunitiesPage />
      </Suspense>
    );
  }
  if (location.pathname === '/app') {
    return (
      <Suspense key="kliqapp" fallback={<PageFallback />}>
        <KliqApp />
      </Suspense>
    );
  }
  if (location.pathname === '/trust') {
    return (
      <Suspense key="trust" fallback={<PageFallback />}>
        <TrustCenterPage />
      </Suspense>
    );
  }
  if (location.pathname === '/official' || location.pathname === '/verify') {
    return (
      <Suspense key="official" fallback={<PageFallback />}>
        <OfficialBrandPage />
      </Suspense>
    );
  }
  if (location.pathname === '/appeals') {
    return (
      <Suspense key="appeals" fallback={<PageFallback />}>
        <AppealsPage />
      </Suspense>
    );
  }
  if (location.pathname === '/accessibility') {
    return (
      <Suspense key="accessibility" fallback={<PageFallback />}>
        <AccessibilityRoute />
      </Suspense>
    );
  }
  if (location.pathname === '/your-privacy-rights' || location.pathname === '/privacy-addendum') {
    return (
      <Suspense key="privacy-addendum" fallback={<PageFallback />}>
        <PrivacyAddendumPage />
      </Suspense>
    );
  }
  if (location.pathname === '/law-enforcement') {
    return (
      <Suspense key="law-enforcement" fallback={<PageFallback />}>
        <LawEnforcementPage />
      </Suspense>
    );
  }
  if (location.pathname === '/blog') {
    return (
      <Suspense key="blog-index" fallback={<PageFallback />}>
        <BlogIndexPage />
      </Suspense>
    );
  }
  if (location.pathname.startsWith('/blog/')) {
    const slug = location.pathname.replace('/blog/', '').replace(/\/$/, '');
    return (
      <Suspense key={`blog-post-${slug}`} fallback={<PageFallback />}>
        <BlogPostPage slug={slug} />
      </Suspense>
    );
  }
  const rootSlug = location.pathname.replace(/^\//, '').replace(/\/$/, '');
  if (featureSlugs.has(rootSlug)) {
    return (
      <Suspense key={`feature-${rootSlug}`} fallback={<PageFallback />}>
        <FeatureLandingPage slug={rootSlug} />
      </Suspense>
    );
  }
  if (comparisonSlugs.has(rootSlug)) {
    return (
      <Suspense key={`comparison-${rootSlug}`} fallback={<PageFallback />}>
        <ComparisonLandingPage slug={rootSlug} />
      </Suspense>
    );
  }
  const legalPaths = LEGAL_PATHS;
  if (legalPaths.includes(location.pathname)) {
    const slug = location.pathname.replace(/^\//, '');
    return (
      <Suspense key={`legal-${slug}`} fallback={<PageFallback />}>
        <LegalPage slug={slug} />
      </Suspense>
    );
  }
  if (location.pathname.startsWith('/live/room') && hasEntered) {
    return (
      <Suspense key="live-room" fallback={<PageFallback />}>
        <LiveStreamRoom />
      </Suspense>
    );
  }
  if (location.pathname.startsWith('/groups/room') && hasEntered) {
    return (
      <Suspense key="group-room" fallback={<PageFallback />}>
        <GroupRoom />
      </Suspense>
    );
  }
  if (location.pathname === '/games/chess' || location.pathname.startsWith('/games/chess/')) {
    return (
      <Suspense key="chess" fallback={<PageFallback />}>
        <ChessGame />
      </Suspense>
    );
  }
  const gameSlugMatch = location.pathname.match(/^\/games\/([^/]+)\/?$/);
  if (gameSlugMatch && PLAYABLE_GAME_SLUGS.includes(gameSlugMatch[1].toLowerCase())) {
    const slug = gameSlugMatch[1].toLowerCase();
    return (
      <Suspense key={`game-${slug}`} fallback={<PageFallback />}>
        <GamePlayPage slug={slug} />
      </Suspense>
    );
  }
  if (location.pathname === '/studio/music' && hasEntered) {
    return (
      <Suspense key="studio-music" fallback={<PageFallback />}>
        <StudioMusicPage />
      </Suspense>
    );
  }
  if (location.pathname.startsWith('/studio/') && hasEntered) {
    return (
      <Suspense key={`studio-section-${location.pathname}`} fallback={<PageFallback />}>
        <StudioSectionPage />
      </Suspense>
    );
  }
  if (location.pathname === '/call/start' && hasEntered) {
    return (
      <Suspense key="call-start" fallback={<PageFallback />}>
        <StartCallPage />
      </Suspense>
    );
  }
  if (location.pathname.startsWith('/call') && hasEntered) {
    return (
      <Suspense key="video-call" fallback={<PageFallback />}>
        <VideoCallRoom />
      </Suspense>
    );
  }
  // Showcase is advertisement + onboarding only.
  // Signed-in accounts are sent into the product app; guests see marketing.
  if (location.pathname === '/showcase' || forceShowcase) {
    if (hasEntered || hasPersistedRealSession()) {
      return <Navigate to="/" replace />;
    }
    return (
      <Suspense key="showcase" fallback={<PageFallback />}>
        <Showcase />
      </Suspense>
    );
  }

  // No account yet: home and unknown marketing paths → Showcase.
  // Product deep links → login (with return URL). Public /user/:id stays viewable.
  if (!hasEntered && !hasPersistedRealSession()) {
    if (isPublicProfilePath(location.pathname)) {
      // fall through to Desktop/Mobile for public profile viewing
    } else if (isAuthRequiredProductPath(location.pathname)) {
      const next = `${location.pathname}${location.search || ''}`;
      return <Navigate to={authPathWithNext(next)} replace />;
    } else {
      return (
        <Suspense key="showcase-marketing" fallback={<PageFallback />}>
          <Showcase />
        </Suspense>
      );
    }
  }

  // Use a stable key based on mobile/desktop to ensure proper unmounting
  // This prevents React from trying to reconcile hooks between different component types
  const appKey = `app-${isMobile ? 'mobile' : 'desktop'}`;

  return (
    <Suspense key={appKey} fallback={<PageFallback />}>
      <div className="min-h-screen" key={appKey}>
        {isMobile ? (
          <MobileApp key="mobile-app" />
        ) : (
          <DesktopApp key="desktop-app" />
        )}
      </div>
    </Suspense>
  );
}

export default App;
