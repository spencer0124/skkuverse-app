import type { RemoteMessage } from '@react-native-firebase/messaging';

export function shouldIncrementBadge({ notification, data }: Pick<RemoteMessage, 'notification' | 'data'>): boolean {
  const osDrawsBanner = Boolean(notification);
  const leadsToNoticesTab = data?.type === 'notice';
  return osDrawsBanner && leadsToNoticesTab;
}
