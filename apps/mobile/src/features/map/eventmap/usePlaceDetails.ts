import { useQuery } from '@tanstack/react-query';
import { dataOrFallback } from '@skkuverse/shared';
import { placeDetailsQueryOptions } from './eventmap.client';
import type { PlaceDetail } from './place-detail.types';

const NO_DETAILS: Record<string, PlaceDetail> = {};

export function usePlaceDetails(overlayEndpoint: string | null) {
  const query = useQuery(placeDetailsQueryOptions(overlayEndpoint));
  return { ...query, data: dataOrFallback(query, NO_DETAILS) };
}
