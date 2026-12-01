import { useCallback } from 'react';
import { useMapLayout } from '../useMapLayout';
import { useMapTask } from '../useMapTask';
import { useSelectedCampus } from '../useSelectedCampus';

export function useThisWeek() {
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
  };
}
