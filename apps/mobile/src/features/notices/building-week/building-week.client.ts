// SEE: docs/decisions/0020-app-architecture.md (D1): one client for the server's /notices module.
import { queryOptions } from '@tanstack/react-query';
import { ApiEndpoints, parseOrThrow, safeGet } from '@skkuverse/shared';
import dummyWeek from './__fixtures__/building-week.json';
import { buildingWeekSchema } from './building-week.schema';
import type { BuildingWeek } from './building-week.types';

export const BUILDING_WEEK_KEY = ['notices', 'building-week'] as const;

/** WHY: the route is not served yet, so a debug build reads this dummy through the real parser, whatever window was asked. */
function readDummyWeek(): BuildingWeek {
  return parseOrThrow(buildingWeekSchema, dummyWeek.data, 'notices.buildingWeek.dummy');
}

export async function fetchBuildingWeek(from: string, to: string): Promise<BuildingWeek> {
  if (__DEV__) return readDummyWeek();
  const result = await safeGet(
    ApiEndpoints.noticesPlaces(),
    (envelope) => parseOrThrow(buildingWeekSchema, envelope.data, 'GET /v2/notices/places'),
    { params: { from, to } },
  );
  if (result.ok) return result.data;
  throw result.failure;
}

/** WHY: the route sends `Cache-Control: private, max-age=300`, and both bounds are always passed, since it refuses one alone. */
export function buildingWeekQueryOptions(from: string, to: string, enabled: boolean) {
  return queryOptions<BuildingWeek>({
    queryKey: [...BUILDING_WEEK_KEY, from, to],
    queryFn: () => fetchBuildingWeek(from, to),
    enabled,
    staleTime: 5 * 60_000,
  });
}
