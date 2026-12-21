import { useEffect } from 'react';
import { useSettingsStore, type TabRoute } from '@skkuverse/shared';

export function useTabFocusTracking(tabRoute: TabRoute | null, logSwitch: (tab: TabRoute) => void) {
  const setLastTab = useSettingsStore((s) => s.setLastTab);

  useEffect(() => {
    if (!tabRoute) return;
    logSwitch(tabRoute);
    setLastTab(tabRoute);
  }, [tabRoute, logSwitch, setLastTab]);
}
