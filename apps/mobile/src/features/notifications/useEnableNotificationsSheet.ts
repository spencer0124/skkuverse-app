import type { RefObject } from 'react';
import type { SheetRef } from '@skkuverse/sds';
import { useAuthStore, useNotificationStore } from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import { setMasterEnabled, setTaxiEnabled } from './notifications.service';
import { isTaxiNotificationOn } from './taxi-switch.rules';
import { useEnableNotificationsFlow } from './useEnableNotificationsFlow';

async function enableMasterSwitch(uid: string): Promise<void> {
  try {
    await setMasterEnabled(uid, true);
  } catch (err) {
    logHandledError('notifications/enable-master-on-grant', err);
  }
}

async function enableTaxiSwitch(uid: string): Promise<void> {
  try {
    await setTaxiEnabled(uid, true);
  } catch (err) {
    logHandledError('notifications/enable-taxi-on-grant', err);
  }
}

export interface EnableNotificationsSheetOptions {
  /** a grant also turns the taxi switch on when the user had turned it off. */
  alsoEnableTaxi?: boolean;
  /** replaces the session-wide dismissal the settings screens read. */
  onDismiss?: () => void;
}

export function useEnableNotificationsSheet(
  sheetRef: RefObject<SheetRef | null>,
  { alsoEnableTaxi = false, onDismiss }: EnableNotificationsSheetOptions = {},
) {
  const uid = useAuthStore((s) => s.uid);
  const setEnableSheetDismissed = useNotificationStore(
    (s) => s.setEnableSheetDismissedThisSession,
  );

  const { handleEnable: grantAndEnable } = useEnableNotificationsFlow({
    onResolved: ({ granted }) => {
      void (async () => {
        if (granted && uid) {
          await enableMasterSwitch(uid);
          const { preferences } = useNotificationStore.getState();
          if (alsoEnableTaxi && !isTaxiNotificationOn(preferences.taxiEnabled)) await enableTaxiSwitch(uid);
        }
        sheetRef.current?.dismiss();
      })();
    },
  });

  const markDismissed = onDismiss ?? (() => setEnableSheetDismissed(true));

  return { grantAndEnable, markDismissed };
}
