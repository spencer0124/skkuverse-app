import { queryClient } from '@skkuverse/shared';
import { miniAppFeedQueryOptions } from '../web.client';
import type { MiniAppFeedEntry } from '../web.types';
import { hasFeedEntry, toFeedPush } from './feed.rules';

const AFTER_SERVER_FEED_CACHE_MS = 5_000;

async function refetchMiniAppFeed(miniAppId: string): Promise<MiniAppFeedEntry[] | undefined> {
  const { queryKey } = miniAppFeedQueryOptions(miniAppId);
  await queryClient.invalidateQueries({ queryKey });
  return queryClient.getQueryData(queryKey);
}

export function refreshMiniAppFeedOnPush(data: Record<string, unknown> | undefined): void {
  const push = toFeedPush(data);
  if (!push) return;
  const { miniAppId, entryId } = push;
  void refetchMiniAppFeed(miniAppId)
    .then((entries) => {
      if (entryId === null || hasFeedEntry(entries, entryId)) return;
      setTimeout(() => void refetchMiniAppFeed(miniAppId), AFTER_SERVER_FEED_CACHE_MS);
    })
    .catch(() => undefined);
}
