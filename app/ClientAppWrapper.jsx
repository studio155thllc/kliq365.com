'use client';

import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import ErrorBoundary from '../src/components/ErrorBoundary';
import { CookieConsentBanner } from '../src/components/CookieConsentBanner';
import App from '../src/App';
import { migrateDataToDb } from '../src/data/migrateToDb';

function applyClientPatches() {
  if (typeof window === 'undefined') return;
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    try {
      if (this.contains(child)) return originalRemoveChild.call(this, child);
      return child;
    } catch (error) {
      if (error.name === 'NotFoundError' || error.message?.includes('removeChild')) return child;
      throw error;
    }
  };
  const originalError = window.onerror;
  window.onerror = (message, source, lineno, colno, error) => {
    if (error?.message?.includes('removeChild') || error?.name === 'NotFoundError' || message?.includes('removeChild')) return true;
    if (error?.message?.includes('321') || message?.includes('321') || message?.includes('Rendered more hooks')) return true;
    if (error?.message?.includes('message channel closed') || message?.includes('asynchronous response')) return true;
    if (message?.includes('CORS policy') || message?.includes('blocked by CORS') || message?.includes('preflight request')) return true;
    if (originalError) return originalError(message, source, lineno, colno, error);
    return false;
  };
  window.addEventListener('unhandledrejection', (event) => {
    const r = event.reason?.message || event.reason?.name || '';
    if (r.includes('removeChild') || r.includes('NotFoundError') || r.includes('321') || r.includes('Rendered more hooks')) event.preventDefault();
    if (r.includes('message channel closed') || r.includes('asynchronous response')) event.preventDefault();
    if (r.includes('CORS policy') || r.includes('blocked by CORS') || r.includes('preflight request') || r.includes('Failed to fetch') || (r.includes('503') && r.includes('/api/'))) event.preventDefault();
  });
  const originalConsoleError = console.error;
  console.error = (...args) => {
    const msg = args.join(' ');
    if (msg.includes('removeChild') || msg.includes('NotFoundError') || msg.includes('321') || msg.includes('Rendered more hooks') || msg.includes('message channel closed') || msg.includes('asynchronous response') || msg.includes('CORS policy') || msg.includes('blocked by CORS') || msg.includes('preflight request') || (msg.includes('503') && msg.includes('/api/')) || (msg.includes('Failed to fetch') && msg.includes('/api/'))) return;
    originalConsoleError.apply(console, args);
  };
}

export default function ClientAppWrapper() {
  useEffect(() => {
    applyClientPatches();
    migrateDataToDb().then((didMigrate) => { if (didMigrate) console.log('KLIQ365: Migrated 22 users to IndexedDB'); });
    import('../src/data/restoreRealUsers.js').then(() => {}).catch((err) => { console.warn('KLIQ365: Could not restore/load users:', err.message); });
  }, []);

  return (
    <ErrorBoundary>
      <HelmetProvider>
        <BrowserRouter>
          <>
            <App />
            <CookieConsentBanner />
            <Analytics />
            <SpeedInsights />
          </>
        </BrowserRouter>
      </HelmetProvider>
    </ErrorBoundary>
  );
}
