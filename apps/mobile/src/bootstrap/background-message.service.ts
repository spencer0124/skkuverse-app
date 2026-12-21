import type { RemoteMessage } from '@react-native-firebase/messaging';
import { notificationStore } from '@skkuverse/shared';
import { incrementOsBadge } from '@/platform/notifications';
import { shouldIncrementBadge } from './notification-badge.rules';

export async function backgroundMessageHandler(
  remoteMessage: RemoteMessage,
): Promise<void> {
  if (__DEV__) {
    console.log('[fcm] background message:', remoteMessage.messageId);
  }

  if (!shouldIncrementBadge(remoteMessage)) return;

  await incrementOsBadge();
  notificationStore.getState().incrementUnread();
}
