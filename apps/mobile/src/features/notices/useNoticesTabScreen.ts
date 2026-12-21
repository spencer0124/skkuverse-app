import { useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router/react-navigation';
import {
  useNotificationStore,
  useT,
} from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import { clearOsBadge } from '@/platform/notifications';
import { useActiveNoticeTab } from './useActiveNoticeTab';
import { resolveTabSelection } from './picker.rules';
import { useNoticeTabs } from './useNoticeTabs';

function reportPickerFellBackToFirstSource(tabKey: string): void {
  logHandledError(
    'notices/picker-fallback-first-source',
    new Error(`picker fell back to sources[0] on tab '${tabKey}'`),
  );
}

export function useNoticesTabScreen() {
  const { t } = useT();
  const router = useRouter();
  const { data: tabsConfig, isLoading, isError, refetch } = useNoticeTabs();
  const tabs = useMemo(() => tabsConfig?.tabs ?? [], [tabsConfig]);

  useFocusEffect(
    useCallback(() => {
      void clearOsBadge();
      useNotificationStore.getState().resetUnread();
    }, []),
  );

  const { activeTabKey, setActiveTabKey } = useActiveNoticeTab();

  useEffect(() => {
    if (tabs.length > 0 && !activeTabKey) {
      setActiveTabKey(tabs[0].key);
    }
  }, [tabs, activeTabKey, setActiveTabKey]);

  const pickerSelections = useNotificationStore(
    (s) => s.preferences.pickerSelections ?? {},
  );

  const openPicker = useCallback(
    (tabKey: string) => {
      router.push(`/notices/picker?tabKey=${encodeURIComponent(tabKey)}`);
    },
    [router],
  );

  const hasValidTabs = tabs.length > 0;
  const activeTab = useMemo(
    () => tabs.find((tab) => tab.key === activeTabKey),
    [tabs, activeTabKey],
  );

  const selectedSourceIds = useMemo(() => {
    if (!activeTab) return [];
    const selection = resolveTabSelection(activeTab, pickerSelections);
    if (selection.rung === 'first-source') reportPickerFellBackToFirstSource(activeTab.key);
    return selection.ids;
  }, [activeTab, pickerSelections]);

  const pickerSelectorLabel = useMemo(() => {
    if (!activeTab || activeTab.tabMode !== 'picker' || !activeTab.picker) {
      return '';
    }
    return selectedSourceIds
      .map(
        (id) =>
          activeTab.picker!.sources.find((s) => s.id === id)?.name ?? id,
      )
      .join(', ');
  }, [activeTab, selectedSourceIds]);

  return {
    t,
    isLoading,
    isError,
    refetch,
    hasValidTabs,
    activeTab,
    openPicker,
    selectedSourceIds,
    pickerSelectorLabel,
  };
}
