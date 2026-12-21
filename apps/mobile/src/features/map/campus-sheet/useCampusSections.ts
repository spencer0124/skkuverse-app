import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dataOrFallback } from '@skkuverse/shared';
import { CAMPUS_SECTIONS_KEY, campusSectionsQueryOptions } from './campus-sheet.client';
import { DEFAULT_CAMPUS_SECTIONS } from './campus-sheet.constants';

export function useCampusSections() {
  const queryClient = useQueryClient();

  const query = useQuery(campusSectionsQueryOptions());

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: CAMPUS_SECTIONS_KEY });

  return {
    ...query,
    data: dataOrFallback(query, DEFAULT_CAMPUS_SECTIONS),
    refresh,
  };
}
