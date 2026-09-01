import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useRemoteDataQueries } from '@/hooks/useRemoteDataQueries';
import { shouldEnableRemoteData } from '@/lib/shouldEnableRemoteData';

/**
 * Mounts React Query feed/users sync once under QueryClientProvider.
 * Renders nothing — keeps Desktop/Mobile on zustand selectors.
 */
export default function RemoteDataBridge() {
  const location = useLocation();
  const [enabled, setEnabled] = useState(() => shouldEnableRemoteData(location.pathname));

  useEffect(() => {
    const refresh = () => setEnabled(shouldEnableRemoteData(location.pathname));
    refresh();
    window.addEventListener('kliq365-session-ready', refresh);
    return () => window.removeEventListener('kliq365-session-ready', refresh);
  }, [location.pathname]);

  useRemoteDataQueries(enabled);
  return null;
}
