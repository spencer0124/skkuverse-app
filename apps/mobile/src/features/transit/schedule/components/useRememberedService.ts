import { useEffect } from 'react';
import { useSettingsStore } from '@skkuverse/shared';

export function useRememberedService(
  groupId: string,
  isChips: boolean,
  tappedServiceId: string | null,
): string | undefined {
  const remembered = useSettingsStore((s) =>
    isChips && groupId && tappedServiceId === null ? s.lastServiceByGroup[groupId] : undefined,
  );

  useEffect(() => {
    if (isChips && groupId && tappedServiceId) {
      useSettingsStore.getState().setLastService(groupId, tappedServiceId);
    }
  }, [isChips, groupId, tappedServiceId]);

  return remembered;
}
