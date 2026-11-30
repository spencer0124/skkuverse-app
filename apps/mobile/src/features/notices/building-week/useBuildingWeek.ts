import { useQuery } from '@tanstack/react-query';
import { kstDate } from '@skkuverse/shared';
import { useNow } from '@/platform/clock';
import { buildingWeekQueryOptions } from './building-week.client';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const WINDOW_DAYS = 7;

/** WHY: the one query for the week, shared by the markers, the root sheet and the building sheet; it runs from today in Seoul for seven days. */
export function useBuildingWeek(enabled: boolean) {
  const now = useNow(MINUTE_MS);
  const from = kstDate(now);
  const to = kstDate(now + (WINDOW_DAYS - 1) * DAY_MS);
  const { data, isError } = useQuery(buildingWeekQueryOptions(from, to, enabled));
  return { data, isError, now };
}
