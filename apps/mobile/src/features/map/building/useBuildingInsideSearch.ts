import { useQuery } from '@tanstack/react-query';
import { buildingInsideSearchQueryOptions } from './building.client';

export function useBuildingInsideSearch(skkuId: number, query: string) {
  return useQuery(buildingInsideSearchQueryOptions(skkuId, query));
}
