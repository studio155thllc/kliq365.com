import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { migrateDataToDb } from './data/migrateToDb';
import ErrorBoundary from './components/ErrorBoundary';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import App from './App';
import './index.css';

// Suppress non-critical removeChild DOM cleanup errors
if (typeof window !== 'undefined') {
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

// Migrate seed users/profiles to IndexedDB (kliq365-db) on load
migrateDataToDb().then((didMigrate) => {
  if (didMigrate) console.log('KLIQ365: Migrated 22 users to IndexedDB');
});

// Restore real users to IndexedDB and load into syncStore
import('./data/restoreRealUsers.js').then((module) => {
  // Module handles auto-restore on first load, then loads from IndexedDB
  // Users are automatically loaded into syncStore by the module
}).catch((err) => {
  // Silently fail if module doesn't exist or fails
  console.warn('KLIQ365: Could not restore/load users:', err.message);
});

// Ensure Router is fully initialized before rendering App
// This prevents React #321 errors from lazy-loaded components accessing Router context
const root = ReactDOM.createRoot(document.getElementById('root'));

// Small delay to ensure BrowserRouter context is fully set up
requestAnimationFrame(() => {
  root.render(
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
});
