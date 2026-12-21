import { useEffect, useEffectEvent, useRef } from 'react';
import { router, usePathname, useRootNavigationState } from 'expo-router';
import { pendingExternalNoticeLink } from '@/features/notices/notices.service';
import { openPendingSharedNoticeLink, pendingSharedNoticeLink } from '@/features/notices/share-link/share-link.service';
import { devLog } from '@/platform/dev-log';

export function PendingNoticeLinkConsumer() {
  const navState = useRootNavigationState();
  const rootKey = navState?.key;
  const pathname = usePathname();
  const path = useRef(pathname);

  useEffect(() => {
    path.current = pathname;
  }, [pathname]);

  const logRootNavState = useEffectEvent(() => {
    devLog('rootNavState.change', {
      hasKey: !!rootKey,
      index: navState?.index,
      routeCount: navState?.routes?.length,
    });
  });

  useEffect(() => {
    logRootNavState();

    if (!rootKey) return;

    const tryConsume = () => {
      const p = pendingExternalNoticeLink.consume();
      devLog('pendingLink.tryConsume', {
        navStateKey: !!rootKey,
        hasPending: !!p,
      });
      if (!p) return;
      requestAnimationFrame(() => {
        router.push({
          pathname: '/notices/[sourceId]/[articleNo]',
          params: {
            sourceId: p.sourceId,
            articleNo: p.articleNo,
          },
        });
      });
    };

    const openShared = () => openPendingSharedNoticeLink(() => path.current);

    tryConsume();
    openShared();
    const unsubscribe = pendingExternalNoticeLink.subscribe(tryConsume);
    const unsubscribeShared = pendingSharedNoticeLink.subscribe(openShared);
    return () => {
      unsubscribe();
      unsubscribeShared();
    };
  }, [rootKey]);

  return null;
}
