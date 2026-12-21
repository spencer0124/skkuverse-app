import { create } from 'zustand';
import { createPendingSlot } from '@skkuverse/shared';
import { devLog } from '@/platform/dev-log';

interface NoticesUiState {
  activeTabKey: string;
  setActiveTabKey: (key: string) => void;
  accessorySearchQuery: string;
  setAccessorySearchQuery: (q: string) => void;
}

export const useNoticesUiStore = create<NoticesUiState>((set) => ({
  activeTabKey: '',
  setActiveTabKey: (key) => set({ activeTabKey: key }),
  accessorySearchQuery: '',
  setAccessorySearchQuery: (q) => set({ accessorySearchQuery: q }),
}));

export type ExternalEntrySource = 'push' | 'universal_link';

type Pending = { sourceId: string; articleNo: string; source: ExternalEntrySource };

export const externalNoticeLinkQueue = createPendingSlot<Pending>({
  name: 'pendingLink',
  log: devLog,
  describe: (p) => ({ hasSourceId: !!p.sourceId, hasArticleNo: !!p.articleNo, source: p.source }),
});
