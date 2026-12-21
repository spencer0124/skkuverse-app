import { queryOptions } from '@tanstack/react-query';
import { ApiEndpoints, parseOrThrow, safeGet } from '@skkuverse/shared';
import { campusSectionsSchema } from './campus-sheet.schema';
import type { CampusSectionsResponse } from './campus-sheet.types';

export const CAMPUS_SECTIONS_KEY = ['campus', 'sections'] as const;

export function campusSectionsQueryOptions() {
  return queryOptions<CampusSectionsResponse>({
    queryKey: CAMPUS_SECTIONS_KEY,
    queryFn: async () => {
      const result = await safeGet(
        ApiEndpoints.homeCampus(),
        (envelope) => parseOrThrow(campusSectionsSchema, envelope.data, 'GET /ui/home/campus'),
      );

      if (result.ok) {
        return result.data;
      }

      if (__DEV__) {
        console.debug('[campus] API failed:', result.failure);
      }
      throw result.failure;
    },
    staleTime: 60_000,
  });
}
