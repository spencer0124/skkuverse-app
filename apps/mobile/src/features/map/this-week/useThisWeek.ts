import { useCallback } from 'react';
import { useT } from '@skkuverse/shared';
import { useMapLayout } from '../useMapLayout';
import { useMapTask } from '../useMapTask';
import { useSelectedCampus } from '../useSelectedCampus';
import { openThisWeekPage } from './this-week.service';

export function useThisWeek() {
  const { t } = useT();
  const { sheetContentBottom } = useMapLayout();
  const { select } = useMapTask('map');
  const onOpenBuilding = useCallback(
    (skkuId: number) => select({ kind: 'skku_building', placeId: String(skkuId), highlightSpaceCd: null, source: 'list' }),
    [select],
  );
  return {
    campus: useSelectedCampus(),
    bottomPadding: sheetContentBottom,
    onOpenBuilding,
    moreLabel: t('thisWeek.openPage'),
    onMore: openThisWeekPage,
  };
}
