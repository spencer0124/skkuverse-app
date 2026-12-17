import { useMemo } from 'react';
import { useT } from '@skkuverse/shared';
import { STATUS_KEYS } from '../components/useNoticeScheduleSection';
import { WEEKDAY_KEYS } from '../components/useNoticeScheduleText';
import { toBuildingWeekRows } from './building-week.rules';
import type { BuildingWeekDay, BuildingWeekEntry, BuildingWeekScreenRow, BuildingWeekScreenWhen } from './building-week.types';

const DETAIL_SEPARATOR = ' · ';

export interface BuildingWeekNoticeRowView extends BuildingWeekScreenRow {
  lead: string;
  leadSub: string | null;
  /** WHY: the day word that reads "today" takes the accent. */
  todayIn: 'lead' | null;
  detail: string | null;
  statusText: string | null;
}

/** WHY: the one wording of a row, for the building sheet and the root sheet alike. */
export function useBuildingWeekRowView(): (row: BuildingWeekScreenRow) => BuildingWeekNoticeRowView {
  const { t, tpl } = useT();

  return useMemo(() => {
    const dayWord = (day: BuildingWeekDay): string =>
      day.kind === 'today'
        ? t('building.weekNotices.today')
        : day.kind === 'tomorrow'
          ? t('building.weekNotices.tomorrow')
          : t(WEEKDAY_KEYS[day.weekday]);
    const columnOf = (when: BuildingWeekScreenWhen): Pick<BuildingWeekNoticeRowView, 'lead' | 'leadSub' | 'todayIn'> => {
      switch (when.kind) {
        case 'time':
          return { lead: dayWord(when.day), leadSub: when.time, todayIn: when.day.kind === 'today' ? 'lead' : null };
        case 'allDay':
          return { lead: dayWord(when.day), leadSub: null, todayIn: when.day.kind === 'today' ? 'lead' : null };
        case 'until': {
          const day: BuildingWeekDay = when.startDay ?? { kind: 'today' };
          return {
            lead: dayWord(day),
            leadSub: tpl('building.weekNotices.untilDate', when.month, when.day),
            todayIn: day.kind === 'today' ? 'lead' : null,
          };
        }
        case 'deadline':
          return {
            lead: dayWord(when.day),
            leadSub: when.time === null ? t('building.weekNotices.due') : tpl('building.weekNotices.untilTime', when.time),
            todayIn: when.day.kind === 'today' ? 'lead' : null,
          };
      }
    };
    return (row) => {
      const more = row.moreSessions > 0 ? tpl('building.weekNotices.moreSessions', row.moreSessions) : null;
      const detail = [row.rooms, row.department, more].filter((part) => part !== null && part !== '').join(DETAIL_SEPARATOR);
      return {
        ...row,
        ...columnOf(row.when),
        detail: detail === '' ? null : detail,
        statusText: row.status === 'scheduled' ? null : t(STATUS_KEYS[row.status]),
      };
    };
  }, [t, tpl]);
}

export function useBuildingWeekRows(entries: readonly BuildingWeekEntry[], now: number): BuildingWeekNoticeRowView[] {
  const toView = useBuildingWeekRowView();
  return useMemo(() => toBuildingWeekRows(entries, new Date(now)).map(toView), [entries, now, toView]);
}
