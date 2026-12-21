import { useQuery } from '@tanstack/react-query';
import { subwayStationsQueryOptions } from './subway.client';

export function useSubwayStations({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ ...subwayStationsQueryOptions(), enabled });
}
