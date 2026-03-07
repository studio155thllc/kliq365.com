'use client';

import { useState, useEffect } from 'react';
import ClientAppWrapper from './ClientAppWrapper';

/**
 * Renders the SPA only after client mount. During Next.js prerender/SSR we render
 * a minimal shell so BrowserRouter, QueryClient, Helmet, and useLocation() are
 * never run on the server (avoids "basename null", "No QueryClient", "reading 'add'").
 */
export default function ClientOnlyApp() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div id="root" className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" aria-hidden />
      </div>
    );
  }

  return <ClientAppWrapper />;
}
