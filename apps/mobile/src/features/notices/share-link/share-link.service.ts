import { router } from 'expo-router';
import { queryClient } from '@skkuverse/shared';
import { track } from '@/platform/analytics';
import { fetchNoticeByShareCode, noticeDetailQueryOptions } from '../notices.client';
import { decideSharedNoticeFailure, type SharedNoticeFailure } from './share-link.rules';
import { sharedNoticeFailureSignal, sharedNoticeLinkQueue } from './share-link.store';

export { sharedNoticeLinkQueue as pendingSharedNoticeLink } from './share-link.store';

export const sharedNoticeLinkFailure = {
  subscribe: (listener: (failure: SharedNoticeFailure) => void) => sharedNoticeFailureSignal.subscribe(listener),
};

const NOTICES_TAB_PATH = '/notices';

/**
 * WHY: looked up after mount, as a mini-app link is, and seeded into the detail's cache so the screen
 * opens on the answer. One that settles after the user left the notices tab is dropped.
 */
export function openPendingSharedNoticeLink(currentPath: () => string): void {
  const link = sharedNoticeLinkQueue.consume();
  if (!link) return;
  const atConsume = currentPath();
  const isStillWanted = (): boolean => {
    const now = currentPath();
    return now === NOTICES_TAB_PATH || now === atConsume;
  };
  const logOpen = (itemId?: string) =>
    track('link_open', { kind: 'notice', via: 'deeplink', item_id: itemId, src: link.src });

  fetchNoticeByShareCode(link.shareCode).then(
    (notice) => {
      logOpen(`${notice.sourceId}/${notice.articleNo}`);
      queryClient.setQueryData(noticeDetailQueryOptions(notice.sourceId, notice.articleNo).queryKey, notice);
      // QUIRK(react-native-screens): a push in the same frame as the notices tab navigate is coalesced away.
      requestAnimationFrame(() => {
        if (!isStillWanted()) return;
        router.push({
          pathname: '/notices/[sourceId]/[articleNo]',
          params: { sourceId: notice.sourceId, articleNo: String(notice.articleNo) },
        });
      });
    },
    (error: unknown) => {
      logOpen();
      if (isStillWanted()) sharedNoticeFailureSignal.raise(decideSharedNoticeFailure(error));
    },
  );
}
