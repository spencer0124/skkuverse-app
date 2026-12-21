import { create } from 'zustand';
import { createPendingSlot, useSettingsStore, type Campus, type PlaceKind } from '@skkuverse/shared';
import type { ChipSource } from '@/platform/analytics.types';
import type { EntrySource } from '@/platform/analytics.rules';
import { devLog } from '@/platform/dev-log';
import type { MapNavPayload } from '@/features/map/building/building.types';
import { EMPTY_TASK, activeChip, reduceMapTask, type MapTaskAction } from './map-task.rules';
import type { MapTabId } from './map-config.types';
import type { MapTaskState, PageOrigin } from './sheet-stack.types';

interface MapWorldState {
  selectedCampus: Campus;
  overrides: Record<string, boolean>;
  suggestionsSilenced: boolean;
  activeTab: MapTabId;
}

interface MapStoreActions {
  setLayerOverride: (id: string, visible: boolean) => void;
  setSelectedCampus: (id: Campus) => void;
  silenceSuggestions: () => void;
  setActiveTab: (tab: MapTabId) => void;
  dispatchTask: (tab: MapTabId, action: MapTaskAction) => void;
}

export type MapStore = MapWorldState & {
  tasks: Readonly<Record<MapTabId, MapTaskState>>;
} & MapStoreActions;

export const useMapStore = create<MapStore>((set) => ({
  selectedCampus: useSettingsStore.getState().preferredCampus,
  overrides: {},
  suggestionsSilenced: false,
  activeTab: 'map',
  tasks: { map: EMPTY_TASK, transit: EMPTY_TASK },

  setLayerOverride: (id, visible) => {
    set((state) => {
      const task = state.tasks[state.activeTab];
      const chip = activeChip(task);
      return {
        overrides: { ...state.overrides, ...(chip?.layers ?? {}), [id]: visible },
        tasks: chip
          ? { ...state.tasks, [state.activeTab]: reduceMapTask(task, { type: 'releaseChip' }) }
          : state.tasks,
      };
    });
  },

  setSelectedCampus: (id) => {
    set({ selectedCampus: id });
    useSettingsStore.getState().setPreferredCampus(id);
  },

  silenceSuggestions: () => {
    set({ suggestionsSilenced: true });
  },

  setActiveTab: (tab) => {
    set({ activeTab: tab });
  },

  dispatchTask: (tab, action) => {
    set((state) => {
      const next = reduceMapTask(state.tasks[tab], action);
      return next === state.tasks[tab] ? state : { tasks: { ...state.tasks, [tab]: next } };
    });
  },
}));

interface MapNavState {
  pendingNavPayload: MapNavPayload | null;
  setPendingNavPayload: (payload: MapNavPayload) => void;
  consumePendingNavPayload: (tab: MapTabId) => MapNavPayload | null;
}

export const useMapNavStore = create<MapNavState>((set, get) => ({
  pendingNavPayload: null,

  setPendingNavPayload: (payload) => set({ pendingNavPayload: payload }),

  consumePendingNavPayload: (tab) => {
    const current = get().pendingNavPayload;
    if (!current || current.tab !== tab) return null;
    set({ pendingNavPayload: null });
    return current;
  },
}));

type PendingMapPlaceLink = {
  kind: PlaceKind | null;
  placeId: string;
  highlightSpaceCd?: string;
  source?: EntrySource;
  tab: MapTabId;
  origin?: PageOrigin;
};

const mapPlaceLinkSlot = createPendingSlot<PendingMapPlaceLink>({
  name: 'pendingMapPlace',
  log: devLog,
  describe: (p) => ({ kind: p.kind, placeId: p.placeId, tab: p.tab }),
});

export const mapPlaceLinkQueue = {
  set: mapPlaceLinkSlot.set,
  consume: (tab: MapTabId): PendingMapPlaceLink | null => mapPlaceLinkSlot.consume((p) => p.tab === tab),
  subscribe: mapPlaceLinkSlot.subscribe,
};

export const mapChipLinkQueue = createPendingSlot<{ chipId: string; source: ChipSource }>({
  name: 'pendingMapChip',
  log: devLog,
  describe: (link) => ({ chipId: link.chipId, source: link.source }),
});
