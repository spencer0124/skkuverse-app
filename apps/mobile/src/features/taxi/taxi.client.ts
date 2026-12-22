import { queryOptions } from '@tanstack/react-query';
import { parseOrThrow, safeGet } from '@skkuverse/shared';
import { taxiSpotListSchema } from './taxi.schema';
import type { TaxiSpot } from './taxi.types';

// The server's spot-list path is not fixed yet. It is written here alone, so change it when the server publishes the list.
const TAXI_PLACES_PATH = '/taxi/places';

const SPOTS_STALE_TIME = 60_000;

export const TAXI_SPOTS_KEY = ['taxi', 'spots'] as const;

export function taxiSpotsQueryOptions() {
  return queryOptions<TaxiSpot[]>({
    queryKey: TAXI_SPOTS_KEY,
    queryFn: async () => {
      const result = await safeGet(TAXI_PLACES_PATH, (envelope) =>
        parseOrThrow(taxiSpotListSchema, envelope.data, `GET ${TAXI_PLACES_PATH}`).places,
      );
      if (!result.ok) throw result.failure;
      return result.data;
    },
    staleTime: SPOTS_STALE_TIME,
  });
}
