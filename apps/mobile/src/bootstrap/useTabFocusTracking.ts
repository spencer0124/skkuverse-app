import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router/react-navigation';
import { useSettingsStore, type TabRoute } from '@skkuverse/shared';
import { logTabSwitch } from '@/platform/analytics';
import { IS_NATIVE_TABS_ACTIVE } from './shell.service';

export function useTabFocusTracking(tab: TabRoute) {
  const setLastTab = useSettingsStore((s) => s.setLastTab);

  useFocusEffect(
    useCallback(() => {
      if (!IS_NATIVE_TABS_ACTIVE) return;
      logTabSwitch(tab, { withCause: false });
      setLastTab(tab);
    }, [tab, setLastTab]),
  );
}
