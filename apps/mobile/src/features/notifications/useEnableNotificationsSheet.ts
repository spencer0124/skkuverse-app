import type { RefObject } from 'react';
import type { SheetRef } from '@skkuverse/sds';
import { useAuthStore, useNotificationStore } from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import { setMasterEnabled } from './notifications.service';
import { useEnableNotificationsFlow } from './useEnableNotificationsFlow';

async function enableMasterSwitch(uid: string): Promise<void> {
  try {
    await setMasterEnabled(uid, true);
  } catch (err) {
    logHandledError('notifications/enable-master-on-grant', err);
  }
}

export function useEnableNotificationsSheet(sheetRef: RefObject<SheetRef | null>) {
  const uid = useAuthStore((s) => s.uid);
  const setEnableSheetDismissed = useNotificationStore(
    (s) => s.setEnableSheetDismissedThisSession,
  );

  const { handleEnable: grantAndEnable } = useEnableNotificationsFlow({
    onResolved: ({ granted }) => {
      void (async () => {
        if (granted && uid) await enableMasterSwitch(uid);
        sheetRef.current?.dismiss?.();
      })();
    },
  });

  const markDismissed = () => setEnableSheetDismissed(true);

  return { grantAndEnable, markDismissed };
}
