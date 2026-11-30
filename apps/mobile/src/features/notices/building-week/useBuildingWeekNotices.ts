import { useCallback, useMemo } from 'react';
import { useT } from '@skkuverse/shared';
import { track } from '@/platform/analytics';
import { toBuildingEntries } from './building-week.rules';
import { openBuildingWeekNotice } from './building-week.service';
import type { BuildingWeekEntry, BuildingWeekScreenRow } from './building-week.types';
import { useBuildingWeek } from './useBuildingWeek';
import { useBuildingWeekRows } from './useBuildingWeekRows';

const NO_ENTRIES: readonly BuildingWeekEntry[] = [];

export function useBuildingWeekNotices(skkuId: number) {
  const { t } = useT();
  const { data, now } = useBuildingWeek(true);
  const entries = useMemo(() => (data === undefined ? NO_ENTRIES : toBuildingEntries(data, skkuId)), [data, skkuId]);
  const rows = useBuildingWeekRows(entries, now);

  const onOpenRow = useCallback(
    (row: BuildingWeekScreenRow) => {
      track('item_action', { view: 'building_sheet', item_id: String(skkuId), action: 'link', target: 'notice' });
      openBuildingWeekNotice(row.sourceId, row.articleNo);
    },
    [skkuId],
  );

  return { title: t('building.weekNotices.title'), rows, onOpenRow };
}
