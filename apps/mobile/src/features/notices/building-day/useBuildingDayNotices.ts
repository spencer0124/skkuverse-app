import { useCallback, useMemo } from 'react';
import { useT, type TranslationKey } from '@skkuverse/shared';
import { track } from '@/platform/analytics';
import { STATUS_KEYS } from '../components/useNoticeScheduleSection';
import { useNoticeScheduleText } from '../components/useNoticeScheduleText';
import { toBuildingDaySections, toBuildingItems } from './building-day.rules';
import { openBuildingDayNotice } from './building-day.service';
import type { BuildingDayPart, BuildingDayScreenRow, BuildingDayScreenWhen } from './building-day.types';
import { useBuildingDay } from './useBuildingDay';

const PART_KEYS = {
  allDay: 'building.dayNotices.allDay',
  deadline: 'building.dayNotices.deadline',
  timed: 'building.dayNotices.timed',
} as const satisfies Record<BuildingDayPart, TranslationKey>;

export interface BuildingDayNoticeRowView extends BuildingDayScreenRow {
  whenText: string | null;
  statusText: string | null;
}

export interface BuildingDayNoticeSectionView {
  part: BuildingDayPart;
  label: string;
  rows: BuildingDayNoticeRowView[];
}

export function useBuildingDayNotices(skkuId: number) {
  const { t, tpl } = useT();
  const { whenText } = useNoticeScheduleText();
  const { data, now } = useBuildingDay(true);

  const sections = useMemo<BuildingDayNoticeSectionView[]>(() => {
    if (data === undefined) return [];
    const textOf = (when: BuildingDayScreenWhen): string | null => {
      switch (when.kind) {
        case 'time':
          return when.text;
        case 'allDay':
          return null;
        case 'until':
          return tpl('notices.schedule.until', when.time);
        case 'schedule':
          return whenText(when.when);
      }
    };
    return toBuildingDaySections(toBuildingItems(data, skkuId), new Date(now)).map((section) => ({
      part: section.part,
      label: t(PART_KEYS[section.part]),
      rows: section.rows.map((row) => ({
        ...row,
        whenText: textOf(row.when),
        statusText: row.status === 'scheduled' ? null : t(STATUS_KEYS[row.status]),
      })),
    }));
  }, [data, now, skkuId, t, tpl, whenText]);

  const onOpenRow = useCallback(
    (row: BuildingDayScreenRow) => {
      track('item_action', { view: 'building_sheet', item_id: String(skkuId), action: 'link', target: 'notice' });
      openBuildingDayNotice(row.sourceId, row.articleNo);
    },
    [skkuId],
  );

  return { title: t('building.dayNotices.title'), sections, onOpenRow };
}
