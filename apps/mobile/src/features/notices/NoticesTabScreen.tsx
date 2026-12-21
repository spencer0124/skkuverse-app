import { NoticeListPanel } from './NoticeListPanel';
import { NoticeSelector } from './NoticeSelector';
import { NoticesTabStrip } from './components/NoticesTabStrip';
import { NoticeListSkeleton } from './NoticeListSkeleton';
import { NoticeEmptyState } from './NoticeEmptyState';
import { useNoticesTabScreen } from './useNoticesTabScreen';

export function NoticesTabScreen() {
  const {
    t,
    isLoading,
    isError,
    refetch,
    hasValidTabs,
    activeTab,
    openPicker,
    pickerSelectedIds,
    pickerSelectorLabel,
  } = useNoticesTabScreen();

  if (!activeTab) {
    if (isLoading) return <NoticeListSkeleton />;
    if (isError || !hasValidTabs) {
      return (
        <NoticeEmptyState message={t('notices.error')} onRetry={refetch} />
      );
    }
    return null;
  }

  if (activeTab.tabMode === 'picker' && activeTab.picker) {
    return (
      <NoticeListPanel
        sourceIds={pickerSelectedIds}
        scrollsToTopOn="notices"
        listHeader={
          <>
            <NoticesTabStrip />
            <NoticeSelector
              label={pickerSelectorLabel}
              onPress={() => openPicker(activeTab.key)}
            />
          </>
        }
      />
    );
  }

  if (activeTab.tabMode === 'fixed' && activeTab.fixed) {
    return (
      <NoticeListPanel
        sourceId={activeTab.fixed.sourceId}
        scrollsToTopOn="notices"
        listHeader={<NoticesTabStrip />}
      />
    );
  }

  return null;
}
