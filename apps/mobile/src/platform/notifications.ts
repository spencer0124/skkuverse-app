import { Platform } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { getBadgeCountAsync, setBadgeCountAsync } from 'expo-notifications';

export {
  AndroidImportance,
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  deleteNotificationChannelAsync,
  getLastNotificationResponse,
  getNotificationChannelAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationResponse,
} from 'expo-notifications';

export function registerBackgroundMessageHandler(
  handler: Parameters<typeof setBackgroundMessageHandler>[1],
): void {
  setBackgroundMessageHandler(getMessaging(), handler);
}

export async function incrementOsBadge(): Promise<void> {
  if (Platform.OS !== 'ios') return;
  try {
    await setBadgeCountAsync((await getBadgeCountAsync()) + 1);
  } catch (e) {
    if (__DEV__) console.warn('[badge] increment failed:', e);
  }
}

export async function clearOsBadge(): Promise<void> {
  if (Platform.OS !== 'ios') return;
  try {
    await setBadgeCountAsync(0);
  } catch (e) {
    if (__DEV__) console.warn('[badge] clear failed:', e);
  }
}
