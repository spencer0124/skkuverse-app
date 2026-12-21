import { useMemo } from 'react';
import { useLayerOverlays } from '../../useLayerOverlays';
import { topmostEntry } from '../../map-task.rules';
import type { MapConfig } from '../../map-config.types';
import type { MapOverlay } from '../../overlay.types';
import type { MapTaskState } from '../../sheet-stack.types';
import { isFestivalLayer, isLayerVisible, type LayerVisibilityInputs } from '../../layers.rules';
import type { MapHostEventPlaces } from '../../map-host.types';
import { useWindowEdgeClock } from '../canvas/useWindowEdgeClock';

interface UseEventPlacesInputs {
  mapConfig: MapConfig | null;
  activeTask: MapTaskState;
  layerState: LayerVisibilityInputs;
}

export function useEventPlaces({ mapConfig, activeTask, layerState }: UseEventPlacesInputs) {
  const eventEndpoint = useMemo(
    () => mapConfig?.layers.find(isFestivalLayer)?.endpoint ?? null,
    [mapConfig],
  );

  const eventQuery = useLayerOverlays(eventEndpoint ?? '', eventEndpoint !== null);

  const eventOverlays = useMemo(() => eventQuery.data ?? [], [eventQuery.data]);

  const placesById = useMemo(() => {
    const map = new Map<string, MapOverlay>();
    for (const o of eventOverlays) {
      if (o.tap?.kind === 'event') map.set(o.tap.placeId, o);
    }
    return map;
  }, [eventOverlays]);

  const eventSettled = eventEndpoint === null || eventQuery.isFetched;

  const eventPlaces = useMemo<MapHostEventPlaces>(
    () => ({ endpoint: eventEndpoint, overlays: eventOverlays, byId: placesById, settled: eventSettled }),
    [eventEndpoint, eventOverlays, placesById, eventSettled],
  );

  const layerWindows = useMemo(
    () =>
      (mapConfig?.layers ?? []).flatMap((l) =>
        l.defaultVisibleWhen?.kind === 'scheduled' ? l.defaultVisibleWhen.windows : [],
      ),
    [mapConfig],
  );

  const now = useWindowEdgeClock(eventOverlays, layerWindows);

  const selectedPlaceId = useMemo(() => topmostEntry(activeTask, 'event')?.request.placeId ?? null, [activeTask]);

  const selectedPlace = selectedPlaceId ? (placesById.get(selectedPlaceId) ?? null) : null;

  const collisionPeerKey = useMemo(
    () =>
      (mapConfig?.layers ?? [])
        .filter((l) => isFestivalLayer(l) && isLayerVisible(l, layerState, now))
        .map((l) => l.id)
        .join('\n'),
    [mapConfig, layerState, now],
  );

  const collisionPeers = useMemo(
    () => new Set(collisionPeerKey === '' ? [] : collisionPeerKey.split('\n')),
    [collisionPeerKey],
  );

  return { eventPlaces, placesById, now, selectedPlaceId, selectedPlace, collisionPeers };
}
