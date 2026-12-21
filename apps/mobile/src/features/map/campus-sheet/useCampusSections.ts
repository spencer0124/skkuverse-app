import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CAMPUS_SECTIONS_KEY, campusSectionsQueryOptions } from './campus-sheet.client';

export function useCampusSections() {
  const queryClient = useQueryClient();

  const query = useQuery(campusSectionsQueryOptions());

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: CAMPUS_SECTIONS_KEY });

  return {
    ...query,
    refresh,
  };
}
