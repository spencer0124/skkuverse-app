import { useMemo } from 'react';
import { useT, type Campus } from '@skkuverse/shared';
import { toCampusBuildings } from './building-week.rules';
import type { BuildingWeekScreenBuilding } from './building-week.types';
import { useBuildingWeek } from './useBuildingWeek';

export type CampusWeekState = 'loading' | 'failed' | 'empty' | 'listed';

export interface CampusWeekBuildingView extends BuildingWeekScreenBuilding {
  countText: string;
  todayText: string | null;
}

export function useCampusWeekNotices(campus: Campus) {
  const { t, tpl } = useT();
  const { data, now, isError } = useBuildingWeek(true);
  const buildings = useMemo<CampusWeekBuildingView[]>(
    () =>
      data === undefined
        ? []
        : toCampusBuildings(data, campus, new Date(now)).map((building) => ({
            ...building,
            countText: tpl('building.weekNotices.count', building.count),
            todayText: building.isNearestToday ? t('building.weekNotices.today') : null,
          })),
    [data, campus, now, t, tpl],
  );

  const state: CampusWeekState = data === undefined ? (isError ? 'failed' : 'loading') : buildings.length === 0 ? 'empty' : 'listed';

  return {
    title: t('building.weekNotices.title'),
    state,
    buildings,
    emptyText: t('thisWeek.empty.thisWeek'),
    failedText: t('building.weekNotices.loadFailed'),
  };
}
