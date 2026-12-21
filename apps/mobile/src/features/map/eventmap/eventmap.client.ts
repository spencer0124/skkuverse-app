import { queryOptions } from '@tanstack/react-query';
import { parseOrThrow, safeGet } from '@skkuverse/shared';
import { placeDetailsSchema } from './place-detail.schema';
import type { PlaceDetail } from './place-detail.types';
import { LAYER_OVERLAYS_STALE_MS } from '../map.client';

export const PLACE_DETAILS_KEY = ['eventmap', 'place', 'details'] as const;

export function placeDetailsQueryOptions(overlayEndpoint: string | null) {
  const endpoint = overlayEndpoint === null ? null : `${overlayEndpoint}/details`;
  return queryOptions<Record<string, PlaceDetail>>({
    queryKey: [...PLACE_DETAILS_KEY, endpoint],
    queryFn: async () => {
      const result = await safeGet(endpoint as string, (envelope) =>
        parseOrThrow(placeDetailsSchema, envelope.data, 'GET /map/overlays/event/details'),
      );
      if (result.ok) return result.data;
      throw result.failure;
    },
    enabled: endpoint !== null,
    staleTime: LAYER_OVERLAYS_STALE_MS,
  });
}
