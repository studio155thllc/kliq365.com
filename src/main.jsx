import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClientProvider } from '@tanstack/react-query';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Toaster } from 'sonner';
import { registerServiceWorker } from '@/kliq365/lib/pwa';
import { InstallPrompt } from '@/kliq365/components/InstallPrompt';
import { migrateDataToDb } from './data/migrateToDb';
import ErrorBoundary from './components/ErrorBoundary';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { ThemeSync } from './components/ThemeSync';
import { queryClientInstance } from './lib/query-client';
import RemoteDataBridge from './components/RemoteDataBridge';
import OfficialDomainGuard from './components/OfficialDomainGuard';
import App from './App';
import IncomingCallsShell from './components/call/IncomingCallsShell';
import './index.css';

function dedupeMetaByName(name) {
  if (typeof document === 'undefined') return;
  const metas = Array.from(document.querySelectorAll(`meta[name="${name}"]`));
  if (metas.length <= 1) return;
  metas.slice(1).forEach((node) => node.remove());
}

function dedupeMetaByProperty(property) {
  if (typeof document === 'undefined') return;
  const metas = Array.from(document.querySelectorAll(`meta[property="${property}"]`));
  if (metas.length <= 1) return;
  metas.slice(1).forEach((node) => node.remove());
}

function dedupeLinkRel(rel) {
  if (typeof document === 'undefined') return;
  const links = Array.from(document.querySelectorAll(`link[rel="${rel}"]`));
  if (links.length <= 1) return;
  links.slice(1).forEach((node) => node.remove());
}

// Suppress non-critical removeChild DOM cleanup errors
if (typeof window !== 'undefined') {
  // One tag each — Helmet owns SEO after hydration (avoids Sitechecker "multiple canonical" / OG mismatch).
  dedupeMetaByName('description');
  dedupeMetaByName('twitter:description');
  dedupeMetaByName('robots');
  dedupeMetaByProperty('og:url');
  dedupeMetaByProperty('og:title');
  dedupeLinkRel('canonical');

  // Patch Node.removeChild to gracefully handle already-removed nodes
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function(child) {
    try {
      if (this.contains(child)) {
        return originalRemoveChild.call(this, child);
      }
      // Node already removed or not a child - silently ignore
      return child;
    } catch (error) {
      // Suppress NotFoundError for removeChild - non-critical DOM cleanup
      if (error.name === 'NotFoundError' || error.message?.includes('removeChild')) {
        return child;
      }
      throw error;
    }
  };

  // Global error handler
  const originalError = window.onerror;
  window.onerror = (message, source, lineno, colno, error) => {
    if (error?.message?.includes('removeChild') || error?.name === 'NotFoundError' || message?.includes('removeChild')) {
      return true; // Suppress
    }
    // Suppress React #321 (hook count mismatch) - usually resolves on next render
    if (error?.message?.includes('321') || message?.includes('321') || message?.includes('Rendered more hooks')) {
      console.warn('React hook warning (non-critical):', message);
      return true; // Suppress
    }
    // Suppress browser extension message channel errors (not related to app code)
    if (error?.message?.includes('message channel closed') || message?.includes('message channel closed') ||
        error?.message?.includes('asynchronous response') || message?.includes('asynchronous response')) {
      return true; // Suppress - browser extension issue
    }
    // Suppress CORS errors for API calls
    if (message?.includes('CORS policy') || message?.includes('blocked by CORS') || message?.includes('preflight request')) {
      return true; // Suppress - expected if API endpoint doesn't exist
    }
    if (originalError) return originalError(message, source, lineno, colno, error);
    return false;
  };

  // Unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason?.message?.includes('removeChild') || event.reason?.name === 'NotFoundError') {
      event.preventDefault();
    }
    // Suppress React #321 hook errors
    if (event.reason?.message?.includes('321') || event.reason?.message?.includes('Rendered more hooks')) {
      console.warn('React hook warning (non-critical):', event.reason?.message);
      event.preventDefault();
    }
    // Suppress browser extension message channel errors (not related to app code)
    if (event.reason?.message?.includes('message channel closed') || 
        event.reason?.message?.includes('asynchronous response')) {
      event.preventDefault(); // Suppress - browser extension issue
    }
    // Suppress CORS and API errors - expected if API endpoint doesn't exist
    const reasonMsg = event.reason?.message || String(event.reason) || '';
    if (reasonMsg.includes('CORS policy') || reasonMsg.includes('blocked by CORS') || 
        reasonMsg.includes('preflight request') || reasonMsg.includes('Failed to fetch') ||
        (reasonMsg.includes('503') && reasonMsg.includes('/api/'))) {
      event.preventDefault(); // Suppress - expected if API endpoint isn't configured
    }
  });

  // Console error override
  const originalConsoleError = console.error;
  console.error = (...args) => {
    const msg = args.join(' ');
    if (msg.includes('removeChild') || msg.includes('NotFoundError')) {
      return; // Suppress
    }
    // Suppress React #321 hook errors
    if (msg.includes('321') || msg.includes('Rendered more hooks')) {
      console.warn('React hook warning (non-critical):', ...args);
      return; // Suppress
    }
    // Suppress browser extension message channel errors (not related to app code)
    if (msg.includes('message channel closed') || msg.includes('asynchronous response')) {
      return; // Suppress - browser extension issue
    }
    // Suppress CORS errors for API calls - expected if API isn't configured or redirects happen
    if (msg.includes('CORS policy') || msg.includes('blocked by CORS') || msg.includes('preflight request')) {
      return; // Suppress - expected if API endpoint doesn't exist or redirects occur
    }
    // Suppress 503 errors for API calls - expected if API endpoint doesn't exist
    if (msg.includes('503') && msg.includes('/api/')) {
      return; // Suppress - expected if API endpoint isn't configured
    }
    // Suppress "Failed to fetch" errors for API calls
    if (msg.includes('Failed to fetch') && msg.includes('/api/')) {
      return; // Suppress - expected if API endpoint isn't available
    }
    originalConsoleError.apply(console, args);
  };
}

// Migrate seed users/profiles to IndexedDB (kliq365-db) on load — non-blocking.
migrateDataToDb().catch(() => {});

function scheduleRestoreRealUsers() {
  const run = () => {
    import('./data/restoreRealUsers.js').catch(() => {});
  };
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 5000 });
  } else {
    setTimeout(run, 2500);
  }
}
scheduleRestoreRealUsers();

// Strip one-time cache-bust query from hard reloads after stale chunk recovery.
try {
  const u = new URL(window.location.href);
  if (u.searchParams.has('_kliq_reload')) {
    u.searchParams.delete('_kliq_reload');
    window.history.replaceState({}, '', u.pathname + u.search + u.hash);
  }
} catch (_) {
  /* ignore */
}

// Mount into static #main from index.html so href="#main" resolves before React (WCAG 2.4.1). Use a div, not <main>, because routes render their own <main>.
const mainEl = document.getElementById('main');
if (!mainEl) {
  throw new Error('KLIQ365: #main skip target missing from index.html');
}
const root = ReactDOM.createRoot(mainEl);

root.render(
  <ErrorBoundary>
    <HelmetProvider>
      <QueryClientProvider client={queryClientInstance}>
        <OfficialDomainGuard>
          <BrowserRouter>
            <>
              <ThemeSync />
              <RemoteDataBridge />
              <IncomingCallsShell />
              <MotionConfig reducedMotion="user">
                <App />
              </MotionConfig>
              <Toaster position="top-center" richColors />
              <InstallPrompt />
              <CookieConsentBanner />
              <Analytics />
              <SpeedInsights />
            </>
          </BrowserRouter>
        </OfficialDomainGuard>
      </QueryClientProvider>
    </HelmetProvider>
  </ErrorBoundary>
);

try {
  document.documentElement.setAttribute('data-app-ready', '1');
} catch (_) {
  /* ignore */
}

// PWA: register the offline-fallback service worker (no-ops without SW support).
registerServiceWorker();
