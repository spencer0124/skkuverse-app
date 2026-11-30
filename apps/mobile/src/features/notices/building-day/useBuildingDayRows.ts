import { useMemo } from 'react';
import { useT } from '@skkuverse/shared';
import { STATUS_KEYS } from '../components/useNoticeScheduleSection';
import { useNoticeScheduleText } from '../components/useNoticeScheduleText';
import { toBuildingDaySections } from './building-day.rules';
import type { BuildingDayEntry, BuildingDayScreenRow, BuildingDayScreenWhen } from './building-day.types';

const DETAIL_SEPARATOR = ' · ';
const PLACE_SEPARATOR = ' ';

export interface BuildingDayNoticeRowView extends BuildingDayScreenRow {
  lead: string;
  leadSub: string | null;
  detail: string | null;
  statusText: string | null;
}

/** WHY: the one wording of a row, for the building sheet and the campus list alike; `withBuilding` leads the secondary line with the building. */
export function useBuildingDayRows(
  entries: readonly BuildingDayEntry[],
  now: number,
  withBuilding: boolean,
): BuildingDayNoticeRowView[] {
  const { t, tpl } = useT();
  const { whenText } = useNoticeScheduleText();

  return useMemo(() => {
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
    const present = (parts: readonly (string | null)[], separator: string): string | null => {
      const kept = parts.filter((part): part is string => part !== null && part !== '');
      return kept.length > 0 ? kept.join(separator) : null;
    };
    return toBuildingDaySections(entries, new Date(now)).flatMap((section) =>
      section.rows.map((row) => {
        const { lead, leadSub, extra } = leadOf(row.when);
        const place = withBuilding ? present([row.buildingName, row.rooms], PLACE_SEPARATOR) : row.rooms;
        return {
          ...row,
          lead,
          leadSub,
          detail: present(withBuilding ? [place, extra, row.department] : [extra, place, row.department], DETAIL_SEPARATOR),
          statusText: row.status === 'scheduled' ? null : t(STATUS_KEYS[row.status]),
        };
      }),
    );
  }, [entries, now, withBuilding, t, tpl, whenText]);
}
