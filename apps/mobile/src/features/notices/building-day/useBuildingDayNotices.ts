import { useCallback, useMemo } from 'react';
import { useT, type TranslationKey } from '@skkuverse/shared';
import { track } from '@/platform/analytics';
import { STATUS_KEYS } from '../components/useNoticeScheduleSection';
import { useNoticeScheduleText } from '../components/useNoticeScheduleText';
import { toBuildingDaySections, toBuildingItems, toBuildingName } from './building-day.rules';
import { openBuildingDayNotice } from './building-day.service';
import type { BuildingDayPart, BuildingDayScreenRow, BuildingDayScreenWhen } from './building-day.types';
import { useBuildingDay } from './useBuildingDay';

const PART_KEYS = {
  allDay: 'building.dayNotices.allDay',
  deadline: 'building.dayNotices.deadline',
} as const satisfies Partial<Record<BuildingDayPart, TranslationKey>>;

const DETAIL_SEPARATOR = ' · ';

export interface BuildingDayNoticeRowView extends BuildingDayScreenRow {
  lead: string;
  leadSub: string | null;
  detail: string | null;
  statusText: string | null;
}

export interface BuildingDayNoticeSectionView {
  part: BuildingDayPart;
  label: string | null;
  rows: BuildingDayNoticeRowView[];
}

export function useBuildingDayNotices(skkuId: number) {
  const { t, tpl } = useT();
  const { whenText } = useNoticeScheduleText();
  const { data, now } = useBuildingDay(true);

  const sections = useMemo<BuildingDayNoticeSectionView[]>(() => {
    if (data === undefined) return [];
    const leadOf = (when: BuildingDayScreenWhen): { lead: string; leadSub: string | null; extra: string | null } => {
      switch (when.kind) {
        case 'time':
          return { lead: when.start, leadSub: when.end, extra: null };
        case 'allDay':
          return { lead: t('building.dayNotices.allDay'), leadSub: null, extra: when.when && whenText(when.when) };
        case 'deadline':
          return {
            lead: when.time === null ? t('building.dayNotices.due') : tpl('building.dayNotices.untilTime', when.time),
            leadSub: null,
            extra: when.when && whenText(when.when),
          };
      }
    };
    return toBuildingDaySections(toBuildingItems(data, skkuId), new Date(now), toBuildingName(data, skkuId)).map((section) => ({
      part: section.part,
      label: section.part === 'timed' ? null : t(PART_KEYS[section.part]),
      rows: section.rows.map(({ when, ...row }) => {
        const { lead, leadSub, extra } = leadOf(when);
        const detail = [extra, row.rooms, row.department].filter((part) => part !== null && part !== '').join(DETAIL_SEPARATOR);
        return {
          ...row,
          when,
          lead,
          leadSub,
          detail: detail === '' ? null : detail,
          statusText: row.status === 'scheduled' ? null : t(STATUS_KEYS[row.status]),
        };
      }),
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
