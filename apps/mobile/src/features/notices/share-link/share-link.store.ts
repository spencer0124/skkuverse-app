import { createPendingSlot } from '@skkuverse/shared';
import { devLog } from '@/platform/dev-log';
import type { SharedNoticeFailure } from './share-link.rules';

type PendingSharedNotice = { shareCode: string; src: string | undefined };

// `+native-intent.tsx` runs outside the React tree, so a link waits here until the root layout's consumer can
// look it up.
export const sharedNoticeLinkQueue = createPendingSlot<PendingSharedNotice>({
  name: 'pendingSharedNotice',
  log: devLog,
  describe: (p) => ({ hasSrc: p.src !== undefined }),
});

const failureListeners = new Set<(failure: SharedNoticeFailure) => void>();

export const sharedNoticeFailureSignal = {
  raise(failure: SharedNoticeFailure) {
    failureListeners.forEach((listener) => {
      listener(failure);
    });
  },
  subscribe(listener: (failure: SharedNoticeFailure) => void): () => void {
    failureListeners.add(listener);
    return () => {
      failureListeners.delete(listener);
    };
  },
};
