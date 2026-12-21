import { useCallback } from 'react';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { useFocusEffect } from 'expo-router/react-navigation';
import { useSettingsStore, type TabRoute } from '@skkuverse/shared';
import { logTabSwitch } from '@/platform/analytics';
import { SHELL } from './shell.service';

const GLASS_AVAILABLE = isLiquidGlassAvailable();

export function useTabFocusTracking(tab: TabRoute) {
  const setLastTab = useSettingsStore((s) => s.setLastTab);

  useFocusEffect(
    useCallback(() => {
      if (!GLASS_AVAILABLE || SHELL === 'shared-map') return;
      logTabSwitch(tab, { withCause: false });
      setLastTab(tab);
    }, [tab, setLastTab]),
  );
}
