import { useMemo } from 'react';
import { useT, type Campus } from '@skkuverse/shared';
import { toCampusEntries } from './building-day.rules';
import { openBuildingDayNotice } from './building-day.service';
import type { BuildingDayEntry, BuildingDayScreenRow } from './building-day.types';
import { useBuildingDay } from './useBuildingDay';
import { useBuildingDayRows } from './useBuildingDayRows';

const NO_ENTRIES: readonly BuildingDayEntry[] = [];

export type CampusDayState = 'loading' | 'failed' | 'empty' | 'listed';

export function useCampusDayNotices(campus: Campus) {
  const { t } = useT();
  const { data, now, isError } = useBuildingDay(true);
  const entries = useMemo(() => (data === undefined ? NO_ENTRIES : toCampusEntries(data, campus)), [data, campus]);
  const rows = useBuildingDayRows(entries, now, true);

  const state: CampusDayState =
    data === undefined ? (isError ? 'failed' : 'loading') : rows.length === 0 ? 'empty' : 'listed';

  return {
    title: t('building.dayNotices.title'),
    state,
    rows,
    emptyText: t('thisWeek.empty.today'),
    failedText: t('building.dayNotices.loadFailed'),
    onOpenRow: (row: BuildingDayScreenRow) => openBuildingDayNotice(row.sourceId, row.articleNo),
  };
}
