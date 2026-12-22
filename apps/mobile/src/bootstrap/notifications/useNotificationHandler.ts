import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import {
  addNotificationResponseReceivedListener,
  getLastNotificationResponse,
  incrementOsBadge,
  scheduleNotificationAsync,
} from '@/platform/notifications';
import { notificationStore } from '@skkuverse/shared';
import {
  getInitialNotification,
  onNotificationOpenedApp,
  onForegroundMessage,
} from '@/platform/messaging';
import {
  consumeNotificationResponse,
  navigateFromNotification,
  type NotificationData,
} from './notifications.service';
import { resolveNotificationChannel } from './notification-channels.rules';
import { devLog } from '@/platform/dev-log';
import { refreshMiniAppFeedOnPush } from '@/features/web/feed/feed.service';

export function useNotificationHandler() {
  const initialHandled = useRef(false);

  useEffect(() => {
    if (!initialHandled.current) {
      initialHandled.current = true;
      getInitialNotification().then((message) => {
        devLog('getInitialNotification.resolve', {
          hasMessage: !!message,
          dataKeys: message?.data ? Object.keys(message.data) : null,
          dataType: typeof message?.data?.type === 'string' ? message.data.type : null,
        });
        if (message?.data) {
          const result = navigateFromNotification(message.data as NotificationData);
          devLog('getInitialNotification.navigate', { result });
        }
      });

      const lastResponse = getLastNotificationResponse();
      if (lastResponse) {
        devLog('expo.lastResponse', {
          dataKeys: Object.keys(lastResponse.notification.request.content.data ?? {}),
        });
        const data = consumeNotificationResponse(lastResponse);
        if (data) {
          const result = navigateFromNotification(data);
          devLog('expo.lastResponse.navigate', { result });
        }
      }
    }

    const unsubscribeOpened = onNotificationOpenedApp((message) => {
      devLog('onNotificationOpenedApp', {
        dataKeys: message.data ? Object.keys(message.data) : null,
        dataType: typeof message.data?.type === 'string' ? message.data.type : null,
      });
      if (message.data) {
        const result = navigateFromNotification(message.data as NotificationData);
        devLog('onNotificationOpenedApp.navigate', { result });
      }
    });

    const unsubscribeForeground = onForegroundMessage(async (message) => {
      devLog('onForegroundMessage', {
        messageId: message.messageId,
        dataKeys: message.data ? Object.keys(message.data) : null,
        hasNotification: !!message.notification,
      });

      const { notification, data } = message;

      refreshMiniAppFeedOnPush(data as Record<string, unknown> | undefined);

      if (!notification) return;

      if (Platform.OS === 'android') {
        try {
          const channelId = resolveNotificationChannel(data);
          await scheduleNotificationAsync({
            content: {
              title: notification.title,
              body: notification.body,
              data: data ?? {},
            },
            // `trigger: null` files it under expo's fallback channel, not the user's category.
            trigger: channelId === null ? null : { channelId },
          });
        } catch (e) {
          if (__DEV__) console.warn('[notifications] scheduleNotificationAsync failed:', e);
        }
      }

      if (data?.type !== 'notice') return;

      await incrementOsBadge();
      notificationStore.getState().incrementUnread();
    });

    const responseSubscription = addNotificationResponseReceivedListener((response) => {
      devLog('expo.response', {
        dataKeys: Object.keys(response.notification.request.content.data ?? {}),
      });
      const data = consumeNotificationResponse(response);
      if (!data) return;
      const result = navigateFromNotification(data);
      devLog('expo.response.navigate', { result });
    });

    return () => {
      unsubscribeOpened();
      unsubscribeForeground();
      responseSubscription.remove();
    };
  }, []);
}
