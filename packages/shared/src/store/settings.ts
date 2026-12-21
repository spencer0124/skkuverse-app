import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStateStorage } from './mmkv-storage';

import type { Campus } from '../utils/campus.constants';
import type { SubwayChoice, SubwayDirectionKey } from '../utils/subway-line.types';
export { CAMPUSES, type Campus } from '../utils/campus.constants';

export type AppLanguage = 'ko' | 'en' | 'zh';

export type TabRoute = 'home' | 'campus' | 'transit' | 'notices';

export type SeenKey = 'intro' | 'eskaraWhatsNew' | 'eskaraMapPromo' | 'eskaraPushAsk';

export type TransitGroupState = 'collapsed' | 'expanded';

export interface SettingsState {
  preferredCampus: Campus;
  appLanguage: AppLanguage;
  lastTab: TabRoute;
  onboardingCompleted: boolean;
  primaryDeptId: string | null;
  interestDeptIds: string[];
  seen: Partial<Record<SeenKey, true>>;
  miniAppOptIns: string[];
  pendingMiniAppOptIns: string[];
  lastServiceByGroup: Record<string, string>;
  transitGroupStates: Record<string, TransitGroupState>;
  subwayChoices: Record<string, SubwayChoice>;
}

interface SettingsActions {
  setPreferredCampus: (campus: Campus) => void;
  setAppLanguage: (language: AppLanguage) => void;
  setLastTab: (tab: TabRoute) => void;
  setLastService: (groupId: string, serviceId: string) => void;
  setTransitGroupState: (groupId: string, state: TransitGroupState) => void;
  setSubwayLine: (stationId: string, lineCode: string) => void;
  setSubwayDirection: (stationId: string, lineCode: string, direction: SubwayDirectionKey) => void;
  markSeen: (key: SeenKey) => void;
  setMiniAppOptIn: (miniAppId: string, on: boolean) => void;
  clearMiniAppOptIns: () => void;
  setMiniAppOptInPending: (miniAppId: string, pending: boolean) => void;
  completeOnboarding: (data: {
    campus: Campus;
    primaryDeptId: string | null;
    interestDeptIds: string[];
  }) => void;
  restoreOnboardingFromRemote: (data: {
    primaryDeptId: string | null;
    interestDeptIds: string[];
  }) => void;
  resetUserScopedState: () => void;
}

export type SettingsStore = SettingsState & SettingsActions;

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      preferredCampus: 'hssc',
      appLanguage: 'ko',
      lastTab: 'notices',
      onboardingCompleted: false,
      primaryDeptId: null,
      interestDeptIds: [],
      seen: {},
      miniAppOptIns: [],
      pendingMiniAppOptIns: [],
      lastServiceByGroup: {},
      transitGroupStates: {},
      subwayChoices: {},

      setPreferredCampus: (campus) => set({ preferredCampus: campus }),
      setAppLanguage: (language) => set({ appLanguage: language }),
      setLastTab: (tab) => set({ lastTab: tab }),
      setLastService: (groupId, serviceId) =>
        set((s) => ({ lastServiceByGroup: { ...s.lastServiceByGroup, [groupId]: serviceId } })),
      setTransitGroupState: (groupId, state) =>
        set((s) => ({ transitGroupStates: { ...s.transitGroupStates, [groupId]: state } })),
      setSubwayLine: (stationId, lineCode) =>
        set((s) => ({
          subwayChoices: {
            ...s.subwayChoices,
            [stationId]: { ...s.subwayChoices[stationId], line: lineCode },
          },
        })),
      setSubwayDirection: (stationId, lineCode, direction) =>
        set((s) => {
          const station = s.subwayChoices[stationId];
          return {
            subwayChoices: {
              ...s.subwayChoices,
              [stationId]: { ...station, direction: { ...station?.direction, [lineCode]: direction } },
            },
          };
        }),
      markSeen: (key) => set((s) => ({ seen: { ...s.seen, [key]: true } })),
      setMiniAppOptIn: (miniAppId, on) =>
        set((s) => {
          const others = s.miniAppOptIns.filter((id) => id !== miniAppId);
          return { miniAppOptIns: on ? [...others, miniAppId] : others };
        }),
      clearMiniAppOptIns: () => set({ miniAppOptIns: [], pendingMiniAppOptIns: [] }),
      setMiniAppOptInPending: (miniAppId, pending) =>
        set((s) => {
          const others = s.pendingMiniAppOptIns.filter((id) => id !== miniAppId);
          return { pendingMiniAppOptIns: pending ? [...others, miniAppId] : others };
        }),
      completeOnboarding: (data) =>
        set({
          preferredCampus: data.campus,
          primaryDeptId: data.primaryDeptId,
          interestDeptIds: data.interestDeptIds,
          onboardingCompleted: true,
        }),
      restoreOnboardingFromRemote: (data) =>
        set({
          primaryDeptId: data.primaryDeptId,
          interestDeptIds: data.interestDeptIds,
          onboardingCompleted: true,
        }),
      resetUserScopedState: () =>
        set({
          onboardingCompleted: false,
          primaryDeptId: null,
          interestDeptIds: [],
        }),
    }),
    {
      name: 'settings',
      version: 5,
      storage: createJSONStorage(() => mmkvStateStorage),
      migrate: (persisted, version) => {
        const state = { ...(persisted as Record<string, unknown>) };
        if (version === 0) {
          delete state.selectedDeptIds;
          delete state.selectedLibIds;
          delete state.setSelectedDeptIds;
          delete state.setSelectedLibIds;
        }
        if ((version ?? 0) < 2) {
          state.onboardingCompleted = true;
          state.primaryDeptId = state.primaryDeptId ?? null;
          state.interestDeptIds = state.interestDeptIds ?? [];
        }
        if ((version ?? 0) < 3) {
          if (state.lastTab === 'more') state.lastTab = 'home';
        }
        if ((version ?? 0) < 4) {
          delete state.pickerSelections;
          delete state.setPickerSelection;
        }
        if ((version ?? 0) < 5) {
          state.seen = state.introSeen === true ? { intro: true } : {};
          delete state.introSeen;
          delete state.completeIntro;
        }
        return state as unknown as SettingsStore;
      },
    },
  ),
);
