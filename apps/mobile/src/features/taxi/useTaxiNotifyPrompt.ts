import { useCallback, useEffect, useRef, useState } from 'react';
import type { SheetRef } from '@skkuverse/sds';
import { useNotificationStore, useSettingsStore, type PushPermissionStatus } from '@skkuverse/shared';
import { track } from '@/platform/analytics';
import { checkPermission } from '@/platform/messaging';
import { shouldPromptTaxiNotifications } from './notify-prompt.rules';

export const TAXI_NOTIFY_COPY = {
  title: '출발 전에 알려드릴게요',
  description: '출발 10분 전 알림과 새 참여자·댓글 소식을 받으려면 알림을 허용해 주세요',
  cta: '알림 허용하기',
};

interface Input {
  postId: string;
  isParticipant: boolean;
  isPast: boolean;
}

export function useTaxiNotifyPrompt({ postId, isParticipant, isPast }: Input) {
  const sheetRef = useRef<SheetRef>(null);
  const seen = useSettingsStore((s) => s.seen.taxiNotifyPrompt === true);
  const [permission, setPermission] = useState<PushPermissionStatus | null>(null);
  const openedAt = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void checkPermission().then((status) => {
      if (cancelled) return;
      useNotificationStore.getState().setPermissionStatus(status);
      setPermission(status);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const shouldPrompt = shouldPromptTaxiNotifications({ isParticipant, isPast, permission, seen });
  useEffect(() => {
    if (!shouldPrompt) return;
    useSettingsStore.getState().markSeen('taxiNotifyPrompt');
    sheetRef.current?.present?.();
    openedAt.current = Date.now();
    track('view_open', { view: 'taxi_notify_prompt', item_id: postId, source: 'other' });
  }, [shouldPrompt, postId]);

  const onDismiss = useCallback(() => {
    if (openedAt.current === null) return;
    track('view_close', { view: 'taxi_notify_prompt', item_id: postId, dwell_ms: Date.now() - openedAt.current });
    openedAt.current = null;
  }, [postId]);

  return { sheetRef, onDismiss };
}
