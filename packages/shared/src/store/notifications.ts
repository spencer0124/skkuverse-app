import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStateStorage } from './mmkv-storage';
import type { PreferencesDocument } from './notifications.types';

export type PushPermissionStatus =
  | 'notDetermined'
  | 'authorized'
  | 'denied'
  | 'provisional';

interface NotificationState {
  fcmToken: string | null;
  deviceId: string | null;
  isTokenRegistered: boolean;
  permissionStatus: PushPermissionStatus;
  preferences: PreferencesDocument;
  unreadCount: number;
  enableSheetDismissedThisSession: boolean;
}

interface NotificationActions {
  setFcmToken: (token: string | null) => void;
  setDeviceId: (id: string | null) => void;
  setIsTokenRegistered: (v: boolean) => void;
  setPermissionStatus: (s: PushPermissionStatus) => void;
  setPreferences: (p: PreferencesDocument) => void;
  resetPreferences: () => void;
  incrementUnread: () => void;
  resetUnread: () => void;
  setEnableSheetDismissedThisSession: (v: boolean) => void;
}

export type NotificationStore = NotificationState & NotificationActions;

export const DEFAULT_PREFERENCES: PreferencesDocument = {
  enabled: false,
  categoryEnabled: { essential: true, services: false, notices: false },
  noticeTabEnabled: {},
  pickerSelections: {},
  subscribedTopics: [],
  derivedAt: null,
  onboardedAt: null,
};

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      fcmToken: null,
      deviceId: null,
      isTokenRegistered: false,
      permissionStatus: 'notDetermined',
      preferences: DEFAULT_PREFERENCES,
      unreadCount: 0,
      enableSheetDismissedThisSession: false,

      setFcmToken: (fcmToken) => set({ fcmToken }),
      setDeviceId: (deviceId) => set({ deviceId }),
      setIsTokenRegistered: (isTokenRegistered) => set({ isTokenRegistered }),
      setPermissionStatus: (permissionStatus) => set({ permissionStatus }),
      setPreferences: (preferences) => set({ preferences }),
      resetPreferences: () => set({ preferences: DEFAULT_PREFERENCES }),
      incrementUnread: () => set((s) => ({ unreadCount: s.unreadCount + 1 })),
      resetUnread: () => set({ unreadCount: 0 }),
      setEnableSheetDismissedThisSession: (enableSheetDismissedThisSession) =>
        set({ enableSheetDismissedThisSession }),
    }),
    {
      name: 'notifications',
      version: 2,
      storage: createJSONStorage(() => mmkvStateStorage),
      partialize: (state) => ({
        fcmToken: state.fcmToken,
        deviceId: state.deviceId,
        isTokenRegistered: state.isTokenRegistered,
        permissionStatus: state.permissionStatus,
        unreadCount: state.unreadCount,
      }),
    },
  ),
);

export const notificationStore = useNotificationStore;
