import { queryOptions } from '@tanstack/react-query';
import { parseOrThrow, safeGet } from '@skkuverse/shared';
import { taxiPlaceListSchema } from './taxi.schema';
import type { TaxiServedPlace } from './taxi.types';

const TAXI_PLACES_PATH = '/taxi-pool/places';

const PLACES_STALE_TIME = 300_000;

const TAXI_PLACES_KEY = ['taxi', 'places'] as const;

export function taxiPlacesQueryOptions() {
  return queryOptions<TaxiServedPlace[]>({
    queryKey: TAXI_PLACES_KEY,
    queryFn: async () => {
      const result = await safeGet(TAXI_PLACES_PATH, (envelope) =>
        parseOrThrow(taxiPlaceListSchema, envelope.data, `GET ${TAXI_PLACES_PATH}`).places,
      );
      if (!result.ok) throw result.failure;
      return result.data;
    },
    staleTime: PLACES_STALE_TIME,
  });
}
