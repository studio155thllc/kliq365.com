import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { migrateDataToDb } from './data/migrateToDb';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App';
import './index.css';

// Suppress non-critical removeChild DOM cleanup errors
if (typeof window !== 'undefined') {
  const originalError = window.onerror;
  window.onerror = (message, source, lineno, colno, error) => {
    // Suppress removeChild errors - they're non-critical DOM cleanup warnings
    if (error?.message?.includes('removeChild') || error?.name === 'NotFoundError' || message?.includes('removeChild')) {
      console.warn('DOM cleanup warning (suppressed):', message);
      return true; // Prevent default error handling
    }
    if (originalError) return originalError(message, source, lineno, colno, error);
    return false;
  };

  // Also catch unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason?.message?.includes('removeChild') || event.reason?.name === 'NotFoundError') {
      console.warn('DOM cleanup warning (suppressed):', event.reason);
      event.preventDefault(); // Prevent default error handling
    }
  });
}

// Migrate seed users/profiles to IndexedDB (kliq365-db) on load
migrateDataToDb().then((didMigrate) => {
  if (didMigrate) console.log('KLIQ365: Migrated 22 users to IndexedDB');
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <HelmetProvider>
      <BrowserRouter>
        <App />
        <Analytics />
        <SpeedInsights />
      </BrowserRouter>
    </HelmetProvider>
  </ErrorBoundary>
);
