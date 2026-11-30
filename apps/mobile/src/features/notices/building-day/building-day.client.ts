// SEE: docs/decisions/0020-app-architecture.md (D1): one client for the server's /notices module.
import { queryOptions } from '@tanstack/react-query';
import { ApiEndpoints, parseOrThrow, safeGet } from '@skkuverse/shared';
import dummyDay from './__fixtures__/building-day.json';
import { buildingDaySchema } from './building-day.schema';
import type { BuildingDay } from './building-day.types';

export const BUILDING_DAY_KEY = ['notices', 'building-day'] as const;

/** WHY: the route is not served yet, so a debug build reads this dummy through the real parser, whatever date was asked. */
function readDummyDay(): BuildingDay {
  return parseOrThrow(buildingDaySchema, dummyDay.data, 'notices.buildingDay.dummy');
}

export async function fetchBuildingDay(date: string): Promise<BuildingDay> {
  if (__DEV__) return readDummyDay();
  const result = await safeGet(
    ApiEndpoints.noticesPlaces(),
    (envelope) => parseOrThrow(buildingDaySchema, envelope.data, 'GET /v2/notices/places'),
    { params: { date } },
  );
  if (result.ok) return result.data;
  throw result.failure;
}

/** WHY: the route sends `Cache-Control: private, max-age=300`, and `date` is always passed so the key and the response agree. */
export function buildingDayQueryOptions(date: string, enabled: boolean) {
  return queryOptions<BuildingDay>({
    queryKey: [...BUILDING_DAY_KEY, date],
    queryFn: () => fetchBuildingDay(date),
    enabled,
    staleTime: 5 * 60_000,
  });
}
