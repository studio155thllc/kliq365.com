import { useEffect } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchPostEntities, fetchUsersList } from '@/api/postsApi';
import { useSyncStore } from '@/store/syncStore';

const FEED_PAGE_SIZE = 20;

/**
 * React Query owned fetch for feed + users (deduped cache).
 * Mirrors results into zustand so Desktop/Mobile keep working.
 */
export function useRemoteDataQueries(enabled = true) {
  const applyFeedPage = useSyncStore((s) => s.applyFeedPage);
  const applyUsersFromApi = useSyncStore((s) => s.applyUsersFromApi);

  const feedQuery = useInfiniteQuery({
    queryKey: ['feed', 'posts'],
    enabled,
    initialPageParam: null,
    staleTime: 30_000,
    retry: (count, err) => {
      const status = err?.status;
      if (status === 503 || status === 0) return false;
      return count < 1;
    },
    queryFn: async ({ pageParam }) => {
      const data = await fetchPostEntities({
        limit: FEED_PAGE_SIZE,
        ...(pageParam ? { cursor: pageParam } : {}),
      });
      const raw = Array.isArray(data?.posts)
        ? data.posts
        : Array.isArray(data?.items)
          ? data.items
          : [];
      return { posts: raw, nextCursor: data?.nextCursor || null };
    },
    getNextPageParam: (last) => last?.nextCursor || undefined,
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'directory'],
    enabled,
    staleTime: 60_000,
    retry: (count, err) => {
      const status = err?.status;
      if (status === 503 || status === 404 || status === 0) return false;
      return count < 1;
    },
    queryFn: fetchUsersList,
  });

  useEffect(() => {
    if (!feedQuery.data?.pages) return;
    const all = feedQuery.data.pages.flatMap((p) => p.posts || []);
    const last = feedQuery.data.pages[feedQuery.data.pages.length - 1];
    applyFeedPage(all, last?.nextCursor || null, { append: false });
  }, [feedQuery.data, applyFeedPage]);

  useEffect(() => {
    if (!usersQuery.data) return;
    applyUsersFromApi(usersQuery.data);
  }, [usersQuery.data, applyUsersFromApi]);

  return { feedQuery, usersQuery };
}
