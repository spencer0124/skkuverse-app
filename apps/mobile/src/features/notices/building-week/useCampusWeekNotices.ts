import { useMemo } from 'react';
import { useT, type Campus } from '@skkuverse/shared';
import { toCampusBuildings } from './building-week.rules';
import { openBuildingWeekNotice } from './building-week.service';
import type { BuildingWeekScreenRow } from './building-week.types';
import { useBuildingWeek } from './useBuildingWeek';
import { useBuildingWeekRowView, type BuildingWeekNoticeRowView } from './useBuildingWeekRows';

export type CampusWeekState = 'loading' | 'failed' | 'empty' | 'listed';

export interface CampusWeekBuildingView {
  skkuId: number;
  name: string;
  count: number;
  rows: BuildingWeekNoticeRowView[];
  moreText: string | null;
}

export function useCampusWeekNotices(campus: Campus) {
  const { t, tpl } = useT();
  const { data, now, isError } = useBuildingWeek(true);
  const toView = useBuildingWeekRowView();
  const buildings = useMemo<CampusWeekBuildingView[]>(
    () =>
      data === undefined
        ? []
        : toCampusBuildings(data, campus, new Date(now)).map((building) => ({
            skkuId: building.skkuId,
            name: building.name,
            count: building.count,
            rows: building.rows.map(toView),
            moreText: building.moreCount > 0 ? tpl('building.weekNotices.more', building.moreCount) : null,
          })),
    [data, campus, now, toView, tpl],
  );

  const state: CampusWeekState = data === undefined ? (isError ? 'failed' : 'loading') : buildings.length === 0 ? 'empty' : 'listed';

  return {
    title: t('building.weekNotices.title'),
    state,
    buildings,
    emptyText: t('thisWeek.empty.thisWeek'),
    failedText: t('building.weekNotices.loadFailed'),
    onOpenRow: (row: BuildingWeekScreenRow) => openBuildingWeekNotice(row.sourceId, row.articleNo),
  };
}
