import { queryOptions } from '@tanstack/react-query';
import { parseOrThrow, safeGet } from '@skkuverse/shared';
import { taxiSpotListSchema } from './taxi.schema';
import type { TaxiSpot } from './taxi.types';

const TAXI_SPOTS_PATH = '/taxi-pool/departure-spots';

const SPOTS_STALE_TIME = 300_000;

export const TAXI_SPOTS_KEY = ['taxi', 'spots'] as const;

export function taxiSpotsQueryOptions() {
  return queryOptions<TaxiSpot[]>({
    queryKey: TAXI_SPOTS_KEY,
    queryFn: async () => {
      const result = await safeGet(TAXI_SPOTS_PATH, (envelope) =>
        parseOrThrow(taxiSpotListSchema, envelope.data, `GET ${TAXI_SPOTS_PATH}`).departureSpots,
      );
      if (!result.ok) throw result.failure;
      return result.data;
    },
    staleTime: SPOTS_STALE_TIME,
  });
}
