import { useMemo, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useNow } from '@/platform/clock';
import { NO_BOARD_FILTERS, hasActiveFilter, toBoardRows, toFilterOptions, toHistoryRows } from './board.rules';
import { taxiHistoryQueryOptions, taxiPastQueryOptions, taxiUpcomingQueryOptions } from './taxi.repository';
import type { TaxiBoardFilters, TaxiPost } from './taxi.types';

export type TaxiBoardTab = 'find' | 'history';
export type TaxiBoardStatus = 'loading' | 'error' | 'ready';

const CLOCK_EVERY_MS = 30_000;

export function useTaxiBoard(uid: string) {
  const router = useRouter();
  const now = useNow(CLOCK_EVERY_MS);
  const [tab, setTab] = useState<TaxiBoardTab>('find');
  const [filters, setFilters] = useState<TaxiBoardFilters>(NO_BOARD_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const upcoming = useQuery(taxiUpcomingQueryOptions());
  const past = useInfiniteQuery({ ...taxiPastQueryOptions(), enabled: !filters.hidePast });
  const history = useInfiniteQuery({ ...taxiHistoryQueryOptions(uid), enabled: tab === 'history' });

  const findPosts = useMemo<TaxiPost[]>(
    () => [...(upcoming.data ?? []), ...(past.data?.pages.flatMap((page) => page.posts) ?? [])],
    [upcoming.data, past.data],
  );
  const historyPosts = useMemo<TaxiPost[]>(() => history.data?.pages.flatMap((page) => page.posts) ?? [], [history.data]);

  const rows = useMemo(
    () => (tab === 'find' ? toBoardRows(findPosts, filters, now) : toHistoryRows(historyPosts, now)),
    [tab, findPosts, historyPosts, filters, now],
  );
  const filterOptions = useMemo(() => toFilterOptions(findPosts, filters.route), [findPosts, filters.route]);

  const active = tab === 'find' ? { first: upcoming.isPending, failed: upcoming.isError } : { first: history.isPending, failed: history.isError };
  const status: TaxiBoardStatus = active.failed ? 'error' : active.first ? 'loading' : 'ready';
  const nextPage = tab === 'find' ? past : history;

  return {
    tab,
    filters,
    filterSheetOpen,
    filterActive: hasActiveFilter(filters),
    filterOptions,
    rows,
    now,
    status,
    refreshing,
    loadingMore: nextPage.isFetchingNextPage,
    onTabChange: (value: string) => setTab(value === 'history' ? 'history' : 'find'),
    onToggleHidePast: (hidePast: boolean) => setFilters((prev) => ({ ...prev, hidePast })),
    onToggleRecruitingOnly: (recruitingOnly: boolean) => setFilters((prev) => ({ ...prev, recruitingOnly })),
    onFiltersChange: (next: Partial<TaxiBoardFilters>) => setFilters((prev) => ({ ...prev, ...next })),
    onFiltersReset: () => setFilters((prev) => ({ ...NO_BOARD_FILTERS, hidePast: prev.hidePast, recruitingOnly: prev.recruitingOnly })),
    openFilterSheet: () => setFilterSheetOpen(true),
    closeFilterSheet: () => setFilterSheetOpen(false),
    onRefresh: () => {
      setRefreshing(true);
      const refetched = tab === 'find' ? Promise.all([upcoming.refetch(), filters.hidePast ? null : past.refetch()]) : history.refetch();
      void refetched.finally(() => setRefreshing(false));
    },
    onEndReached: () => {
      if (nextPage.hasNextPage && !nextPage.isFetchingNextPage) void nextPage.fetchNextPage();
    },
    openPost: (postId: string) => router.push({ pathname: '/taxi/[postId]', params: { postId } } as never),
    openCompose: () => router.push('/taxi/new' as never),
  };
}
