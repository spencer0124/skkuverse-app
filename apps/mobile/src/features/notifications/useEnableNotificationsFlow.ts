import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import { getAuth } from '@react-native-firebase/auth';
import { useNotificationStore, useSettingsStore } from '@skkuverse/shared';
import {
  checkPermission,
  ensureRegistered,
  getDeviceToken,
  requestPermission,
  requestPermissionInteractive,
} from '@/platform/messaging';
import { openOsSettings } from '@/platform/handoff';
import { initializeFirestoreNotifications } from './device/device.service';
import { logHandledError } from '@/platform/crashlytics';

interface UseEnableNotificationsFlowOptions {
  onResolved: (outcome: { granted: boolean }) => void;
  additionalOnGranted?: () => Promise<void> | void;
}

export async function registerCurrentDeviceForNotifications(): Promise<void> {
  await ensureRegistered();
  const fcmToken = await getDeviceToken();
  if (!fcmToken) return;
  useNotificationStore.getState().setFcmToken(fcmToken);

  const deviceId = useNotificationStore.getState().deviceId;
  if (!deviceId) return;

  const uid = getAuth().currentUser?.uid;
  if (!uid) return;

  const appLang = useSettingsStore.getState().appLanguage;
  const osLocale: 'ko' | 'en' = appLang === 'ko' ? 'ko' : 'en';
  const appVersion = Constants.expoConfig?.version ?? '0.0.0';
  const platform: 'ios' | 'android' = Platform.OS === 'ios' ? 'ios' : 'android';

  await initializeFirestoreNotifications({
    uid,
    deviceId,
    token: fcmToken,
    platform,
    appVersion,
    osLocale,
  });
  useNotificationStore.getState().setIsTokenRegistered(true);
}

/** a denied permission never re-prompts on iOS. */
export function useEnableNotificationsFlow({
  onResolved,
  additionalOnGranted,
}: UseEnableNotificationsFlowOptions) {
  const sentToSettingsRef = useRef(false);

  const onResolvedRef = useRef(onResolved);
  const additionalOnGrantedRef = useRef(additionalOnGranted);
  useEffect(() => {
    onResolvedRef.current = onResolved;
    additionalOnGrantedRef.current = additionalOnGranted;
  });

  const runGrantedSideEffects = useCallback(async () => {
    try {
      await registerCurrentDeviceForNotifications();
    } catch (err) {
      logHandledError('notifications/register', err);
    }
    const extra = additionalOnGrantedRef.current;
    if (extra) {
      try {
        await extra();
      } catch (err) {
        logHandledError('notifications/additional-on-granted', err);
      }
    }
  }, []);

  const handleEnable = useCallback(async () => {
    const prior = useNotificationStore.getState().permissionStatus;
    // a device never asked reads denied on Android 13+ and can still show the dialog; only a permanent denial answers without one.
    if (Platform.OS === 'android') {
      const { status, settingsOnly } = await requestPermissionInteractive();
      useNotificationStore.getState().setPermissionStatus(status);
      const granted = status === 'authorized' || status === 'provisional';
      if (granted) {
        await runGrantedSideEffects();
        onResolvedRef.current({ granted });
        return;
      }
      if (settingsOnly) {
        sentToSettingsRef.current = true;
        await openOsSettings();
        return;
      }
      onResolvedRef.current({ granted: false });
      return;
    }
    if (prior === 'denied') {
      sentToSettingsRef.current = true;
      await openOsSettings();
      return;
    }
    const status = await requestPermission();
    useNotificationStore.getState().setPermissionStatus(status);
    const granted = status === 'authorized' || status === 'provisional';
    if (granted) {
      await runGrantedSideEffects();
    }
    onResolvedRef.current({ granted });
  }, [runGrantedSideEffects]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (nextState) => {
      if (nextState !== 'active' || !sentToSettingsRef.current) return;
      sentToSettingsRef.current = false;
      // on Android requestPermission() reports authorized whatever the user did in Settings.
      const status = Platform.OS === 'android' ? await checkPermission() : await requestPermission();
      useNotificationStore.getState().setPermissionStatus(status);
      const granted = status === 'authorized' || status === 'provisional';
      if (granted) {
        await runGrantedSideEffects();
      }
      onResolvedRef.current({ granted });
    });
    return () => sub.remove();
  }, [runGrantedSideEffects]);

  return { handleEnable };
}
