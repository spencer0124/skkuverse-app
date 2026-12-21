import type { RemoteMessage } from '@react-native-firebase/messaging';
import { notificationStore } from '@skkuverse/shared';
import { incrementOsBadge } from '@/platform/notifications';

export async function backgroundMessageHandler(
  remoteMessage: RemoteMessage,
): Promise<void> {
  if (__DEV__) {
    console.log('[fcm] background message:', remoteMessage.messageId);
  }

  if (!remoteMessage.notification) return;
  if (remoteMessage.data?.type !== 'notice') return;

  await incrementOsBadge();
  notificationStore.getState().incrementUnread();
}
