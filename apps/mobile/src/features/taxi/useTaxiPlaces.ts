import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { taxiPlacesQueryOptions } from './taxi.client';
import { toPlaceChoices, toPlacesStatus } from './taxi.rules';

export function useTaxiPlaces() {
  const query = useQuery(taxiPlacesQueryOptions());
  const choices = useMemo(() => (query.data ? toPlaceChoices(query.data) : []), [query.data]);
  return {
    choices,
    status: toPlacesStatus(query),
    retry: () => void query.refetch(),
  };
}
