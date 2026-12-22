import { Platform } from 'react-native';
import { router } from 'expo-router';
import {
  AndroidImportance,
  clearLastNotificationResponse,
  deleteNotificationChannelAsync,
  getNotificationChannelAsync,
  setNotificationChannelAsync,
  type NotificationResponse,
} from '@/platform/notifications';
import { createMMKV } from 'react-native-mmkv';
import { getGameOrigins } from '@skkuverse/shared';
import { NotificationChannelId } from './notification-channels.rules';
import { rememberHandled, shouldHandleResponse } from './notification-response.rules';
import {
  resolveNotificationTap,
  type NotificationTap,
  type NotificationTapData,
} from './notification-tap.rules';
import { TAB_PATHS } from '../deep-links/deep-links.rules';
import { pendingMapChipLink, pendingMapPlaceLink } from '@/features/map/map.service';
import { pendingExternalNoticeLink } from '@/features/notices/notices.service';
import { handleSduiAction, pendingMiniAppLink, pendingSduiAction } from '@/features/web/web.service';
import { track } from '@/platform/analytics';
import { devLog } from '@/platform/dev-log';

export type NotificationData = NotificationTapData;

type PushedAction = Omit<Extract<NotificationTap, { kind: 'sdui-action' }>, 'kind'>;

export function resolveTap(data: NotificationData | undefined): NotificationTap {
  devLog('notificationTap.resolve', {
    type: data?.type ?? null,
    keys: data ? Object.keys(data) : null,
  });
  return resolveNotificationTap(data, getGameOrigins());
}

export function applyTap(tap: NotificationTap): boolean {
  if (!tap) {
    devLog('notificationTap.exit', { result: false, reason: 'no-destination' });
    return false;
  }

  switch (tap.kind) {
    case 'notice':
      pendingExternalNoticeLink.set({
        sourceId: tap.sourceId,
        articleNo: tap.articleNo,
        source: 'push',
      });
      track('link_open', { kind: 'notice', via: 'push', item_id: `${tap.sourceId}/${tap.articleNo}` });
      break;

    case 'miniapp':
      pendingMiniAppLink.set(tap.path ? { id: tap.id, path: tap.path, via: 'push' } : { id: tap.id, via: 'push' });
      track('link_open', { kind: 'miniapp', via: 'push', item_id: tap.id });
      break;

    case 'sdui-action':
      pendingSduiAction.set({ actionType: tap.actionType, actionValue: tap.actionValue });
      track('link_open', { kind: 'action', via: 'push', item_id: tap.actionValue });
      break;

    case 'map': {
      if (tap.chipId) pendingMapChipLink.set({ chipId: tap.chipId, source: 'push' });
      if (tap.place) pendingMapPlaceLink.set({ ...tap.place, source: 'push', tab: 'map' });
      const itemId = tap.place
        ? `${tap.place.kind ? `${tap.place.kind}:` : ''}${tap.place.placeId}`
        : `chip:${tap.chipId ?? ''}`;
      track('link_open', { kind: 'map_place', via: 'push', item_id: itemId });
      break;
    }

    case 'taxi':
      router.push(
        (tap.postId === null ? '/taxi' : { pathname: '/taxi/[postId]', params: { postId: tap.postId, to: 'comments' } }) as never,
      );
      track('link_open', { kind: 'taxi', via: 'push', ...(tap.postId !== null && { item_id: tap.postId }) });
      break;
  }

  devLog('notificationTap.exit', { result: true, kind: tap.kind });
  return true;
}

export function navigateFromNotification(data: NotificationData | undefined): boolean {
  const tap = resolveTap(data);

  // navigate reuses the (tabs) entry only while it is in front (expo/expo#35212) and stacks
  // a second tab shell under a pushed page; dismissTo pops back to the one entry.
  if (tap?.kind === 'notice') {
    router.dismissTo('/(tabs)/notices');
  } else if (tap?.kind === 'miniapp') {
    router.dismissTo('/(tabs)/home');
  }
  if (tap?.kind === 'map') {
    const handled = applyTap(tap);
    router.dismissTo('/(tabs)/campus');
    return handled;
  }

  return applyTap(tap);
}

export function openPushedAction({ actionType, actionValue }: PushedAction): void {
  const tabPath = actionType === 'route' ? TAB_PATHS[actionValue] : undefined;
  if (tabPath) {
    router.dismissTo(tabPath as never);
    return;
  }
  handleSduiAction({ actionType, actionValue, source: 'push' });
}

const HANDLED_KEY = 'handled_ids';
const mmkv = createMMKV({ id: 'notification-response' });

function readHandled(): string[] {
  try {
    const raw = mmkv.getString(HANDLED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function consumeNotificationResponse(
  response: NotificationResponse,
): NotificationData | null {
  const { identifier, trigger, content } = response.notification.request;
  const triggerType =
    trigger && 'type' in trigger && typeof trigger.type === 'string'
      ? trigger.type
      : undefined;

  const handled = readHandled();
  if (!shouldHandleResponse(triggerType, identifier, handled)) return null;

  mmkv.set(HANDLED_KEY, JSON.stringify(rememberHandled(handled, identifier)));
  clearLastNotificationResponse();
  return (content.data ?? {}) as NotificationData;
}

/**
 * Android never lets an app raise an existing channel's importance or sound, so a behaviour change
 * ships under a new channel id and the old one is retired here.
 */
const RETIRED_CHANNELS: readonly { from: string; to: string }[] = [
  { from: 'miniapp_general', to: NotificationChannelId.MINIAPP },
];

const CHANNELS = [
  { id: NotificationChannelId.ESSENTIAL, name: '필수 알림' },
  { id: NotificationChannelId.SERVICES, name: '다른 서비스' },
  { id: NotificationChannelId.ACADEMIC, name: '학사 공지' },
  { id: NotificationChannelId.SCHOLARSHIP, name: '장학 공지' },
  { id: NotificationChannelId.CAREER, name: '취업·모집' },
  { id: NotificationChannelId.GENERAL, name: '일반·행사' },
  { id: NotificationChannelId.DEPARTMENT, name: '학과 공지' },
  { id: NotificationChannelId.MINIAPP, name: '미니앱 알림' },
  { id: NotificationChannelId.TAXI_COMMENT, name: '택시 같이 타기 댓글' },
  { id: NotificationChannelId.TAXI_ACTIVITY, name: '택시 같이 타기 참여 소식' },
  { id: NotificationChannelId.TAXI_DEPARTURE, name: '택시 같이 타기 출발 알림' },
] as const;

export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    await retireChannels();
  } catch (e) {
    if (__DEV__) console.warn('[notifications] retireChannels failed:', e);
  }

  try {
    await Promise.all(
      CHANNELS.map((ch) =>
        setNotificationChannelAsync(ch.id, {
          name: ch.name,
          importance: AndroidImportance.HIGH,
        }),
      ),
    );
  } catch (e) {
    if (__DEV__) console.warn('[notifications] setNotificationChannelAsync failed:', e);
  }
}

async function retireChannels(): Promise<void> {
  for (const { from, to } of RETIRED_CHANNELS) {
    const old = await getNotificationChannelAsync(from);
    if (!old) continue;
    if (old.importance === AndroidImportance.NONE) {
      const successor = CHANNELS.find((ch) => ch.id === to);
      if (successor) {
        await setNotificationChannelAsync(successor.id, {
          name: successor.name,
          importance: AndroidImportance.NONE,
        });
      }
    }
    await deleteNotificationChannelAsync(from);
  }
}
