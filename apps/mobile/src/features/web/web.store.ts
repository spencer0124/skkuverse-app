import { createPendingSlot, type MiniAppTarget, type NavigableActionType } from '@skkuverse/shared';
import type { EntrySource } from '@/platform/analytics.rules';
import { devLog } from '@/platform/dev-log';

type PendingMiniAppLink = MiniAppTarget & { via?: EntrySource };

export const miniAppLinkQueue = createPendingSlot<PendingMiniAppLink>({
  name: 'pendingMiniApp',
  log: devLog,
  describe: (p) => ({ id: p.id, path: p.path }),
});

type PendingSduiAction = { actionType: NavigableActionType; actionValue: string };

export const sduiActionQueue = createPendingSlot<PendingSduiAction>({
  name: 'pendingSduiAction',
  log: devLog,
  describe: (p) => ({ actionType: p.actionType }),
});

const unopenableGameListeners = new Set<() => void>();

export const unopenableGameSignal = {
  raise() {
    unopenableGameListeners.forEach((cb) => {
      cb();
    });
  },
  subscribe(cb: () => void): () => void {
    unopenableGameListeners.add(cb);
    return () => {
      unopenableGameListeners.delete(cb);
    };
  },
};
