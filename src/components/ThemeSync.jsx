import { useEffect } from 'react';
import { useSyncStore } from '@/store/syncStore';

/**
 * Applies `settings.theme` from the persisted store to the document root so every route
 * (auth, legal, marketing) respects the same light/dark preference as the main app.
 */
export function ThemeSync() {
  const theme = useSyncStore((s) => s.settings?.theme ?? 'dark');

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.setProperty('color-scheme', isDark ? 'dark' : 'light');
  }, [theme]);

  return null;
}
