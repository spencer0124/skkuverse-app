import { useCallback, useMemo } from 'react';
import { useT } from '@skkuverse/shared';
import { track } from '@/platform/analytics';
import { toBuildingEntries } from './building-day.rules';
import { openBuildingDayNotice } from './building-day.service';
import type { BuildingDayEntry, BuildingDayScreenRow } from './building-day.types';
import { useBuildingDay } from './useBuildingDay';
import { useBuildingDayRows } from './useBuildingDayRows';

const NO_ENTRIES: readonly BuildingDayEntry[] = [];

export function useBuildingDayNotices(skkuId: number) {
  const { t } = useT();
  const { data, now } = useBuildingDay(true);
  const entries = useMemo(() => (data === undefined ? NO_ENTRIES : toBuildingEntries(data, skkuId)), [data, skkuId]);
  const rows = useBuildingDayRows(entries, now, false);

  const onOpenRow = useCallback(
    (row: BuildingDayScreenRow) => {
      track('item_action', { view: 'building_sheet', item_id: String(skkuId), action: 'link', target: 'notice' });
      openBuildingDayNotice(row.sourceId, row.articleNo);
    },
    [skkuId],
  );

  return { title: t('building.dayNotices.title'), rows, onOpenRow };
}
