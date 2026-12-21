import { useCallback } from 'react';
import { logHandledError } from '@/platform/crashlytics';
import { checkForUpdate, reload, stageUpdate } from '@/platform/ota';

interface OTAUpdate {
  checkAndDownload: () => Promise<void>;
  applyUpdate: () => Promise<boolean>;
}

export function useOTAUpdate(): OTAUpdate {
  const checkAndDownload = useCallback(async (): Promise<void> => {
    if (__DEV__) return;
    try {
      const update = await checkForUpdate();
      if (update) await stageUpdate(update);
    } catch {}
  }, []);

  const applyUpdate = useCallback(async (): Promise<boolean> => {
    if (__DEV__) return false;
    try {
      await reload();
      return true;
    } catch (e) {
      logHandledError('ota/reload', e);
      return false;
    }
  }, []);

  return { checkAndDownload, applyUpdate };
}
