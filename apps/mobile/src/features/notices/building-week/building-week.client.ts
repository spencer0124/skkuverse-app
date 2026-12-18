// SEE: docs/decisions/0020-app-architecture.md (D1): one client for the server's /notices module.
import { queryOptions } from '@tanstack/react-query';
import { ApiEndpoints, parseOrThrow, safeGet } from '@skkuverse/shared';
import { buildingWeekSchema } from './building-week.schema';
import type { BuildingWeek, BuildingWeekAccess } from './building-week.types';

export const BUILDING_WEEK_KEY = ['notices', 'building-week'] as const;

export async function fetchBuildingWeek(from: string, to: string): Promise<BuildingWeek> {
  const result = await safeGet(
    ApiEndpoints.noticesPlaces(),
    (envelope) => parseOrThrow(buildingWeekSchema, envelope.data, 'GET /v2/notices/places'),
    { params: { from, to } },
  );
  if (result.ok) return result.data;
  throw result.failure;
}

/** WHY: the route sends `Cache-Control: private, max-age=300`, and both bounds are always passed, since it refuses one alone. */
export function buildingWeekQueryOptions(from: string, to: string, access: BuildingWeekAccess) {
  return queryOptions<BuildingWeek>({
    queryKey: [...BUILDING_WEEK_KEY, from, to],
    queryFn: () => fetchBuildingWeek(from, to),
    staleTime: 5 * 60_000,
    enabled: access === 'signedIn',
  });
}
