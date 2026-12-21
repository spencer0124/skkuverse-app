import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router/react-navigation';
import { authStore, useAuthStore, useNotificationStore, useSettingsStore, useT } from '@skkuverse/shared';
import type { SessionBlocked } from '@/features/auth/auth.types';
import {
  registerCurrentDeviceForNotifications,
  useEnableNotificationsFlow,
} from './useEnableNotificationsFlow';
import {
  errorCode,
  logPushSub,
  requireNotificationSession,
  retryForCurrentUid,
  setMiniAppSubscribed,
} from '@/features/notifications/notifications.service';
import { checkPermission } from '@/platform/messaging';
import { isMiniAppPushOn, optInsToReapply, pendingOptInRetries } from './miniapp-push.rules';
import { activeMiniAppOptIns } from './notifications.constants';
import { logHandledError } from '@/platform/crashlytics';

type Source = 'feed' | 'toggle' | 'uid_change' | 'retry';

const REPLICA_HEAL_DELAY_MS = 15_000;

let healTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleReplicaHeal(): void {
  if (healTimer) clearTimeout(healTimer);
  healTimer = setTimeout(() => {
    healTimer = null;
    registerCurrentDeviceForNotifications().catch((err) =>
      logHandledError('miniapp-push/replica-heal', err),
    );
  }, REPLICA_HEAL_DELAY_MS);
}

export function writeMiniAppSubscription(
  miniAppId: string,
  on: boolean,
  source: Source,
  onDone?: (ok: boolean, blocked?: SessionBlocked) => void,
): void {
  const op = on ? 'on' : 'off';
  const session = requireNotificationSession();
  if ('reason' in session) {
    logPushSub({ miniapp_id: miniAppId, op, source, result: 'fail', error: 'no_uid' });
    onDone?.(false, session);
    return;
  }
  const { uid } = session;
  const settings = useSettingsStore.getState();
  settings.setMiniAppOptIn(miniAppId, on);
  settings.setMiniAppOptInPending(miniAppId, on);

  setMiniAppSubscribed(uid, miniAppId, on)
    .then(() => {
      useSettingsStore.getState().setMiniAppOptInPending(miniAppId, false);
      const registered = useNotificationStore.getState().isTokenRegistered;
      logPushSub({
        miniapp_id: miniAppId,
        op,
        source,
        result: 'ok',
        ...(on && !registered ? { error: 'no_device' } : {}),
      });
      if (on) scheduleReplicaHeal();
      onDone?.(true);
    })
    .catch((err) => {
      logPushSub({ miniapp_id: miniAppId, op, source, result: 'fail', error: errorCode(err) });
      logHandledError(`miniapp-push/${op}`, err);
      onDone?.(false);
    });
}

export function reapplyMiniAppOptIns(prevUid: string, uid: string, deviceMoved: Promise<void>): void {
  const reapply = optInsToReapply({
    prevUid,
    uid,
    optIns: activeMiniAppOptIns(useSettingsStore.getState().miniAppOptIns, Date.now()),
  });
  for (const miniAppId of reapply) {
    void deviceMoved.then(() => retryForCurrentUid((currentUid) => setMiniAppSubscribed(currentUid, miniAppId, true)))
      .then(() => {
        logPushSub({ miniapp_id: miniAppId, op: 'reapply', source: 'uid_change', result: 'ok' });
        scheduleReplicaHeal();
      })
      .catch((err) => {
        logPushSub({
          miniapp_id: miniAppId,
          op: 'reapply',
          source: 'uid_change',
          result: 'fail',
          error: errorCode(err),
        });
        logHandledError('miniapp-push/reapply', err);
      });
  }
}

type PermissionAnswer = Awaited<ReturnType<typeof checkPermission>>;

interface PendingOptInRetryDeps {
  uid: () => string | null;
  pending: () => readonly string[];
  due: (pending: readonly string[]) => string[];
  checkPermission: () => Promise<PermissionAnswer>;
  write: typeof writeMiniAppSubscription;
  clearPending: (miniAppId: string) => void;
  logDenied: (miniAppId: string) => void;
}

export function createPendingOptInRetry(deps: PendingOptInRetryDeps): () => Promise<void> {
  let retried = false;
  return async () => {
    if (retried || !deps.uid()) return;
    retried = true;
    const due = deps.due(deps.pending());
    if (due.length === 0) return;
    const status = await deps.checkPermission();
    const { write, deny } = pendingOptInRetries(due, status === 'authorized' || status === 'provisional');
    for (const id of write) deps.write(id, true, 'retry');
    for (const id of deny) {
      deps.clearPending(id);
      deps.logDenied(id);
    }
  };
}

export const retryPendingMiniAppOptIns = createPendingOptInRetry({
  uid: () => authStore.getState().uid,
  pending: () => useSettingsStore.getState().pendingMiniAppOptIns,
  due: (pending) => activeMiniAppOptIns(pending, Date.now()),
  checkPermission,
  write: writeMiniAppSubscription,
  clearPending: (id) => useSettingsStore.getState().setMiniAppOptInPending(id, false),
  logDenied: (id) => logPushSub({ miniapp_id: id, op: 'on', source: 'retry', result: 'denied' }),
});

export function useMiniAppPush(
  miniAppId: string,
  {
    onPermissionResolved,
  }: {
    onPermissionResolved?: (granted: boolean) => void;
  } = {},
) {
  const { t } = useT();
  const uid = useAuthStore((s) => s.uid);
  const preferences = useNotificationStore((s) => s.preferences);
  const permissionStatus = useNotificationStore((s) => s.permissionStatus);
  const isOn = isMiniAppPushOn(preferences, miniAppId, permissionStatus);
  const [notice, setNotice] = useState<string | null>(null);

  const sourceRef = useRef<Source>('toggle');
  const onPermissionResolvedRef = useRef(onPermissionResolved);
  useEffect(() => {
    onPermissionResolvedRef.current = onPermissionResolved;
  });

  const refreshPermission = useCallback(() => {
    void checkPermission()
      .then((status) => useNotificationStore.getState().setPermissionStatus(status))
      .catch(() => undefined);
  }, []);

  useFocusEffect(refreshPermission);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermission();
    });
    return () => sub.remove();
  }, [refreshPermission]);

  const write = useCallback(
    (on: boolean, source: Source) => {
      writeMiniAppSubscription(miniAppId, on, source, (ok, blocked) => {
        if (blocked) setNotice(t(blocked.messageKey));
        else if (!ok) setNotice(t('eskaraPush.failed'));
        else if (on) setNotice(t('eskaraPush.subscribed'));
      });
    },
    [miniAppId, t],
  );

  const { handleEnable } = useEnableNotificationsFlow({
    onResolved: ({ granted }) => {
      if (granted) {
        write(true, sourceRef.current);
      } else {
        useSettingsStore.getState().setMiniAppOptInPending(miniAppId, false);
        logPushSub({ miniapp_id: miniAppId, op: 'on', source: sourceRef.current, result: 'denied' });
        setNotice(t('eskaraPush.denied'));
      }
      onPermissionResolvedRef.current?.(granted);
    },
  });

  const turnOn = useCallback(
    (source: Source) => {
      sourceRef.current = source;
      useSettingsStore.getState().setMiniAppOptInPending(miniAppId, true);
      void (async () => {
        const status = await checkPermission();
        useNotificationStore.getState().setPermissionStatus(status);
        const granted = status === 'authorized' || status === 'provisional';
        if (granted && useNotificationStore.getState().isTokenRegistered) {
          write(true, source);
          onPermissionResolvedRef.current?.(true);
          return;
        }
        await handleEnable();
      })();
    },
    [handleEnable, write, miniAppId],
  );

  const turnOff = useCallback((source: Source) => write(false, source), [write]);
  const clearNotice = useCallback(() => setNotice(null), []);

  return { uid, isOn, turnOn, turnOff, notice, clearNotice };
}
