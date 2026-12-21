import { useQuery } from '@tanstack/react-query';
import { busStopsQueryOptions } from './transit.client';

export function useBusStops({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ ...busStopsQueryOptions(), enabled });
}
