import { useT } from '@skkuverse/shared';
import { useMapLayout } from '../useMapLayout';
import { useSelectedCampus } from '../useSelectedCampus';
import { openThisWeekPage } from './this-week.service';

export function useThisWeek() {
  const { t } = useT();
  const { sheetContentBottom } = useMapLayout();
  return {
    campus: useSelectedCampus(),
    bottomPadding: sheetContentBottom,
    moreLabel: t('thisWeek.openPage'),
    onMore: openThisWeekPage,
  };
}
