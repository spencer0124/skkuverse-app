import { useCallback, useMemo } from 'react';
import { useT } from '@skkuverse/shared';
import { track, useViewTracking } from '@/platform/analytics';
import { WEEKDAY_KEYS } from '../components/useNoticeScheduleText';
import { toBuildingCalendarDays, toBuildingEntries } from './building-week.rules';
import { openBuildingWeekNotice } from './building-week.service';
import type { BuildingWeekScreenRow } from './building-week.types';
import { useBuildingWeek } from './useBuildingWeek';
import { useBuildingWeekRowView, type BuildingWeekNoticeRowView } from './useBuildingWeekRows';

export type BuildingCalendarState = 'loading' | 'failed' | 'empty' | 'listed';

export interface BuildingCalendarSection {
  key: string;
  title: string;
  data: BuildingWeekNoticeRowView[];
}

/** WHY: the page of one building reads the shared week query, so it waits for a signed-in user as the sheet does and adds no request. */
export function useBuildingCalendar(skkuId: number) {
  const { t, tpl } = useT();
  const { data, now, isError, canRetry, refetch } = useBuildingWeek();
  const toView = useBuildingWeekRowView();
  useViewTracking('building_calendar', String(skkuId), 'building_sheet');

  const sections = useMemo<BuildingCalendarSection[]>(
    () =>
      data === undefined
        ? []
        : toBuildingCalendarDays(toBuildingEntries(data, skkuId), new Date(now)).map((day) => ({
            key: day.date,
            title: tpl('building.calendarDay', day.month, day.dayOfMonth, t(WEEKDAY_KEYS[day.weekday])),
            data: day.rows.map(toView),
          })),
    [data, skkuId, now, toView, t, tpl],
  );

  const state: BuildingCalendarState =
    data === undefined ? (isError ? 'failed' : 'loading') : sections.length === 0 ? 'empty' : 'listed';

  const onOpenRow = useCallback(
    (row: BuildingWeekScreenRow) => {
      track('item_action', { view: 'building_calendar', item_id: String(skkuId), action: 'link', target: 'notice' });
      openBuildingWeekNotice(row.sourceId, row.articleNo);
    },
    [skkuId],
  );

  const onRetry = useCallback(() => void refetch(), [refetch]);

  return {
    state,
    sections,
    emptyText: t('building.calendarEmpty'),
    failedText: t('building.weekNotices.loadFailed'),
    onOpenRow,
    onRetry: canRetry ? onRetry : undefined,
  };
}
