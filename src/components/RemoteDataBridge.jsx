import { useRemoteDataQueries } from '@/hooks/useRemoteDataQueries';

/**
 * Mounts React Query feed/users sync once under QueryClientProvider.
 * Renders nothing — keeps Desktop/Mobile on zustand selectors.
 */
export default function RemoteDataBridge() {
  useRemoteDataQueries(true);
  return null;
}
