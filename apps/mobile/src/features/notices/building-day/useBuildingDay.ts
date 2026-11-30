import { useQuery } from '@tanstack/react-query';
import { kstDate } from '@skkuverse/shared';
import { useNow } from '@/platform/clock';
import { buildingDayQueryOptions } from './building-day.client';

const MINUTE_MS = 60_000;

/** WHY: the one query for the day, shared by the map's markers and the building sheet; `date` is today in Seoul. */
export function useBuildingDay(enabled: boolean) {
  const now = useNow(MINUTE_MS);
  const { data, isError } = useQuery(buildingDayQueryOptions(kstDate(now), enabled));
  return { data, isError, now };
}
