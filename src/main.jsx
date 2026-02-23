import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { migrateDataToDb } from './data/migrateToDb';
import App from './App';
import './index.css';

// Migrate seed users/profiles to IndexedDB (kliq365-db) on load
migrateDataToDb().then((didMigrate) => {
  if (didMigrate) console.log('KLIQ365: Migrated 22 users to IndexedDB');
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
        <Analytics />
        <SpeedInsights />
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
);
