import {
  infiniteQueryOptions,
  keepPreviousData,
  queryOptions,
  type InfiniteData,
} from '@tanstack/react-query';
import {
  ApiEndpoints,
  parseOrThrow,
  safeGet,
  type AppFailure,
} from '@skkuverse/shared';
import { multiSourceNoticePageSchema, noticeDetailSchema, noticePageSchema, noticeTabsSchema } from './notices.schema';
import dummyDetails from './__fixtures__/notice-briefs.json';
import type { NoticeDetail, NoticePage, NoticeTabsConfig } from './notices.types';

export const NOTICE_LIST_KEY = ['notices', 'source'] as const;
export const NOTICE_MULTI_KEY = ['notices', 'multi'] as const;
export const NOTICE_DETAIL_KEY = ['notices', 'detail'] as const;
export const NOTICE_TABS_KEY = ['notices', 'tabs'] as const;

const PAGE_LIMIT = 20;
const TABS_SERVER_MAX_AGE_MS = 60 * 60_000;

export interface NoticeListInputs {
  sourceId: string;
  q?: string;
  enabled?: boolean;
}

export interface MultiSourceNoticeListInputs {
  sourceIds: string[];
  q?: string;
  enabled?: boolean;
}

export function noticeListQueryOptions({ sourceId, q, enabled = true }: NoticeListInputs) {
  return infiniteQueryOptions<
    NoticePage,
    Error,
    InfiniteData<NoticePage, string | null>,
    readonly unknown[],
    string | null
  >({
    queryKey: [...NOTICE_LIST_KEY, sourceId, { q: q ?? '' }],
    initialPageParam: null,
    queryFn: async ({ pageParam }) => {
      const params: Record<string, string | number> = { limit: PAGE_LIMIT };
      if (q) params.q = q;
      if (pageParam) params.cursor = pageParam;
      const result = await safeGet(
        ApiEndpoints.noticesBySource(sourceId),
        (envelope) => parseOrThrow(noticePageSchema, envelope.data, 'GET /v2/notices/source/:sourceId'),
        { params },
      );
      if (result.ok) return result.data;
      throw result.failure;
    },
    getNextPageParam: (last) => (last.hasMore ? last.nextCursor : undefined),
    enabled: enabled && sourceId.length > 0,
    staleTime: 2 * 60_000,
    placeholderData: keepPreviousData,
  });
}

export function multiSourceNoticeListQueryOptions({
  sourceIds,
  q,
  enabled = true,
}: MultiSourceNoticeListInputs) {
  const sortedKey = sourceIds.slice().sort().join(',');

  return infiniteQueryOptions<
    NoticePage,
    Error,
    InfiniteData<NoticePage, string | null>,
    readonly unknown[],
    string | null
  >({
    queryKey: [...NOTICE_MULTI_KEY, sortedKey, { q: q ?? '' }],
    initialPageParam: null,
    queryFn: async ({ pageParam }) => {
      const params: Record<string, string | number> = {
        limit: PAGE_LIMIT,
        sourceIds: sortedKey,
      };
      if (q) params.q = q;
      if (pageParam) params.cursor = pageParam;
      const result = await safeGet(
        ApiEndpoints.noticesMulti(),
        (envelope) => parseOrThrow(multiSourceNoticePageSchema, envelope.data, 'GET /v2/notices'),
        { params },
      );
      if (result.ok) return result.data;
      throw result.failure;
    },
    getNextPageParam: (last) => (last.hasMore ? last.nextCursor : undefined),
    enabled: enabled && sourceIds.length > 0,
    staleTime: 2 * 60_000,
    placeholderData: keepPreviousData,
  });
}

export function noticeDetailQueryOptions(sourceId: string | null, articleNo: number | null) {
  return queryOptions<NoticeDetail, AppFailure>({
    queryKey: [...NOTICE_DETAIL_KEY, sourceId, articleNo],
    queryFn: async () => {
      const result = await safeGet(
        ApiEndpoints.noticeDetail(sourceId!, articleNo!),
        (envelope) => parseOrThrow(noticeDetailSchema, envelope.data, 'GET /v2/notices/:sourceId/:articleNo'),
      );
      if (result.ok) return result.data;
      throw result.failure;
    },
    enabled: sourceId != null && articleNo != null,
    staleTime: 10 * 60_000,
  });
}

export async function fetchNoticeByShareCode(shareCode: string): Promise<NoticeDetail> {
  const result = await safeGet(ApiEndpoints.noticeByShareCode(shareCode), (envelope) =>
    parseOrThrow(noticeDetailSchema, envelope.data, 'GET /v2/notices/share/:code'),
  );
  if (result.ok) return result.data;
  throw result.failure;
}

export function dummyNoticeDetail(sourceId: string, articleNo: number): NoticeDetail | null {
  if (!__DEV__) return null;
  const raw = dummyDetails.find((detail) => detail.sourceId === sourceId && detail.articleNo === articleNo);
  return raw === undefined ? null : parseOrThrow(noticeDetailSchema, raw, 'notices.dummy');
}

export function noticeTabsQueryOptions() {
  return queryOptions<NoticeTabsConfig>({
    queryKey: NOTICE_TABS_KEY,
    queryFn: async () => {
      const result = await safeGet(ApiEndpoints.noticesTabs(), (envelope) =>
        parseOrThrow(noticeTabsSchema, envelope.data, 'GET /notices/tabs'),
      );
      if (result.ok) return result.data;
      throw result.failure;
    },
    staleTime: TABS_SERVER_MAX_AGE_MS,
  });
}
