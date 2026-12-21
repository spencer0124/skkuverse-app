import { useViewTracking } from '@/platform/analytics';
import type { MapSheetEntryOf } from '../sheet-stack.types';
import { useMapWorld } from '../useMapWorld';
import { usePlaceDetails } from './usePlaceDetails';

export function usePlaceSheet(entry: MapSheetEntryOf<'event'>) {
  const { eventPlaces, now } = useMapWorld();
  const { placeId, source } = entry.request;

  const place = eventPlaces.byId.get(placeId) ?? null;
  const detail = usePlaceDetails(eventPlaces.endpoint).data?.[placeId] ?? null;

  useViewTracking('place_sheet', placeId, source);

  const presence = place !== null ? 'present' : eventPlaces.settled ? 'gone' : 'pending';

  return { place, detail, now, gone: presence === 'gone' };
}
