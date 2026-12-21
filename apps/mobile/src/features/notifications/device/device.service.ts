import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { doc, getFirestore, serverTimestamp, setDoc, updateDoc } from '@react-native-firebase/firestore';
import {
  useNotificationStore,
  useSettingsStore,
  type DeviceDocument,
  type PreferencesDocument,
  type UserDocument,
} from '@skkuverse/shared';
import { primeAppCheck } from '@/platform/app-check';
import { logHandledError } from '@/platform/crashlytics';
import { getOrCreateDeviceId } from '@/platform/device-id';
import { ensureRegistered, getDeviceToken, requestPermission } from '@/platform/messaging';
import { shouldQueryPermissionAtLaunch } from '../miniapp-push.rules';
import { activeMiniAppOptIns } from '../notifications.constants';
import {
  ensurePreferencesDoc,
  getPreferences,
  getUserDoc,
  retryForCurrentUid,
  updateUserLocale,
} from '../notifications.service';

const DEVICES = 'devices';

async function registerDevice(
  deviceId: string,
  data: Omit<DeviceDocument, 'lastActive'>,
): Promise<void> {
  await primeAppCheck();
  await setDoc(
    doc(getFirestore(), DEVICES, deviceId),
    {
      ...data,
      lastActive: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function unregisterDevice(
  deviceId: string,
  signal?: AbortSignal,
  onIssued?: () => void,
): Promise<void> {
  await primeAppCheck();
  if (signal?.aborted) return;
  const write = updateDoc(doc(getFirestore(), DEVICES, deviceId), { active: false });
  onIssued?.();
  await write;
}

interface BootstrapParams {
  uid: string;
  deviceId: string;
  token: string;
  platform: 'ios' | 'android';
  appVersion: string;
  osLocale: 'ko' | 'en';
}

interface PreferencesSeed {
  prefs: PreferencesDocument | null;
  error: unknown;
}

async function seedPreferencesIfMissing(
  uid: string,
  existing: PreferencesDocument | null,
): Promise<PreferencesSeed> {
  if (existing) return { prefs: existing, error: null };
  try {
    return { prefs: await ensurePreferencesDoc(uid), error: null };
  } catch (error) {
    return { prefs: null, error };
  }
}

export async function initializeFirestoreNotifications(
  params: BootstrapParams,
): Promise<void> {
  const { uid, deviceId, token, platform, appVersion, osLocale } = params;

  const [userDoc, prefsDoc] = await Promise.all([
    getUserDoc(uid),
    getPreferences(uid),
  ]);

  const bootstrap: Promise<void>[] = [];
  if (userDoc?.locale !== osLocale) {
    bootstrap.push(updateUserLocale(uid, osLocale));
  }

  const seed = await seedPreferencesIfMissing(uid, prefsDoc);

  if (bootstrap.length > 0) {
    await Promise.all(bootstrap);
  }

  await registerDevice(deviceId, {
    uid,
    token,
    platform,
    appVersion,
    active: true,
    subscribedTopics: seed.prefs?.subscribedTopics ?? [],
    notificationsEnabled: seed.prefs?.enabled ?? false,
    locale: osLocale,
  });

  if (seed.error) throw seed.error;
}

function registerForCurrentUid(deviceId: string, token: string, osLocale: UserDocument['locale']): Promise<void> {
  const appVersion = Constants.expoConfig?.version ?? '0.0.0';
  const platform: 'ios' | 'android' = Platform.OS === 'ios' ? 'ios' : 'android';
  return retryForCurrentUid((uid) =>
    initializeFirestoreNotifications({
      uid,
      deviceId,
      token,
      platform,
      appVersion,
      osLocale,
    }),
  );
}

/** a request while 'notDetermined' raises the system dialog on iOS. */
export async function registerPushAtLaunch(deviceId: string, osLocale: UserDocument['locale']): Promise<void> {
  const onboardingCompleted = useSettingsStore.getState().onboardingCompleted;
  const persistedStatus = useNotificationStore.getState().permissionStatus;
  const shouldQueryPermission = shouldQueryPermissionAtLaunch({
    onboardingCompleted,
    persistedStatus,
    optIns: activeMiniAppOptIns(useSettingsStore.getState().miniAppOptIns, Date.now()),
  });
  if (!shouldQueryPermission) return;

  const permStatus = await requestPermission();
  useNotificationStore.getState().setPermissionStatus(permStatus);
  if (permStatus !== 'authorized' && permStatus !== 'provisional') return;

  await ensureRegistered();
  const fcmToken = await getDeviceToken();
  if (__DEV__) console.log('[fcm] token:', fcmToken);
  useNotificationStore.getState().setFcmToken(fcmToken);
  if (!fcmToken) return;

  await registerForCurrentUid(deviceId, fcmToken, osLocale);
  useNotificationStore.getState().setIsTokenRegistered(true);
}

export function registerRefreshedToken(token: string, osLocale: UserDocument['locale']): void {
  if (__DEV__) console.log('[fcm] token refreshed:', token);
  useNotificationStore.getState().setFcmToken(token);

  const storedDeviceId = useNotificationStore.getState().deviceId;
  if (!storedDeviceId) return;

  registerForCurrentUid(storedDeviceId, token, osLocale)
    .then(() => useNotificationStore.getState().setIsTokenRegistered(true))
    .catch((err) => logHandledError('notifications/token-refresh', err));
}

export function moveDeviceToCurrentUid(osLocale: UserDocument['locale']): Promise<void> {
  const deviceId = getOrCreateDeviceId();
  const fcmToken = useNotificationStore.getState().fcmToken;
  if (!deviceId || !fcmToken) return Promise.resolve();
  return registerForCurrentUid(deviceId, fcmToken, osLocale).catch((err) =>
    logHandledError('notifications/auth-transition', err),
  );
}
