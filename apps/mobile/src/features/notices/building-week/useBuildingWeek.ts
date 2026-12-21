import { useQuery } from '@tanstack/react-query';
import { kstDate, useAuthStore } from '@skkuverse/shared';
import { useNow } from '@/platform/clock';
import { buildingWeekQueryOptions } from './building-week.client';
import { isBuildingWeekFailed, toBuildingWeekAccess } from './building-week.rules';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const WINDOW_DAYS = 7;

/** WHY: the one query for the week, shared by the markers, the root sheet and the building sheet; it runs from today in Seoul for seven days. */
export function useBuildingWeek() {
  const now = useNow(MINUTE_MS);
  const from = kstDate(now);
  const to = kstDate(now + (WINDOW_DAYS - 1) * DAY_MS);
  const access = useAuthStore(toBuildingWeekAccess);
  const { data, isError, refetch } = useQuery(buildingWeekQueryOptions(from, to, access));
  return { data, isError: isBuildingWeekFailed(access, isError), canRetry: access === 'signedIn', refetch, now };
}
