import { router } from 'expo-router';
import { queryClient } from '@skkuverse/shared';
import { track } from '@/platform/analytics';
import { devLog } from '@/platform/dev-log';
import { consumeLinkForLanding } from '@/platform/link-landing';
import { fetchNoticeByShareCode, noticeDetailQueryOptions } from '../notices.client';
import { externalNoticeLinkQueue } from '../notices.store';
import { decideSharedNoticeFailure, type SharedNoticeFailure } from './share-link.rules';
import { sharedNoticeFailureSignal, sharedNoticeLinkQueue } from './share-link.store';

export { sharedNoticeLinkQueue as pendingSharedNoticeLink } from './share-link.store';

export const sharedNoticeLinkFailure = {
  subscribe: (listener: (failure: SharedNoticeFailure) => void) => sharedNoticeFailureSignal.subscribe(listener),
};

const NOTICES_TAB_PATH = '/notices';

export function openPendingExternalNoticeLink(currentPath: () => string): void {
  const landing = consumeLinkForLanding(externalNoticeLinkQueue, { landingPath: NOTICES_TAB_PATH, currentPath });
  devLog('pendingLink.tryConsume', { hasPending: landing !== null });
  if (!landing) return;
  const { sourceId, articleNo } = landing.link;
  landing.openWhenLanded(() => {
    router.push({ pathname: '/notices/[sourceId]/[articleNo]', params: { sourceId, articleNo } });
  });
}

export function openPendingSharedNoticeLink(currentPath: () => string): void {
  const landing = consumeLinkForLanding(sharedNoticeLinkQueue, { landingPath: NOTICES_TAB_PATH, currentPath });
  if (!landing) return;
  const { link } = landing;
  const logOpen = (itemId?: string) =>
    track('link_open', { kind: 'notice', via: 'deeplink', item_id: itemId, src: link.src });

  fetchNoticeByShareCode(link.shareCode).then(
    (notice) => {
      logOpen(`${notice.sourceId}/${notice.articleNo}`);
      queryClient.setQueryData(noticeDetailQueryOptions(notice.sourceId, notice.articleNo).queryKey, notice);
      landing.openWhenLanded(() => {
        router.push({
          pathname: '/notices/[sourceId]/[articleNo]',
          params: { sourceId: notice.sourceId, articleNo: String(notice.articleNo) },
        });
      });
    },
    (error: unknown) => {
      logOpen();
      if (landing.isStillWanted()) sharedNoticeFailureSignal.raise(decideSharedNoticeFailure(error));
    },
  );
}
