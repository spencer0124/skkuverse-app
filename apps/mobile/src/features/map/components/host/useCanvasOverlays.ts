import { useDeferredValue, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMapStore } from '../../map.store';
import type { MapTabId } from '../../map-config.types';
import type { MapOverlay } from '../../overlay.types';
import type { MapLensName } from '../../sheet-stack.constants';
import { applyMapLens, overlayLensOf, type PublishedLens } from '../../sheet-lens.rules';
import type { FestivalLayerIds, LayerVisibilityInputs } from '../../layers.rules';

interface UseCanvasOverlaysInputs {
  lenses: ReadonlyMap<string, PublishedLens>;
  activeTab: MapTabId;
  presentationLens: MapLensName;
  layerState: LayerVisibilityInputs;
  festivalLayers: FestivalLayerIds;
  selectedPlaceId: string | null;
  selectedPlace: MapOverlay | null;
}

export function useCanvasOverlays({
  lenses,
  activeTab,
  presentationLens,
  layerState,
  festivalLayers,
  selectedPlaceId,
  selectedPlace,
}: UseCanvasOverlaysInputs) {
  const stackIds = useMapStore(useShallow((s) => s.tasks[s.activeTab].stack.map((e) => e.id)));

  const overlayLens = useMemo(
    () => overlayLensOf(lenses.values(), activeTab, stackIds),
    [lenses, activeTab, stackIds],
  );
  const shownLens = useMemo(() => applyMapLens(overlayLens, presentationLens), [overlayLens, presentationLens]);

  const deferredCanvasOverlays = useDeferredValue(
    useMemo(
      () => ({
        layerState,
        festivalLayers,
        selectedPlaceId,
        selectedPlace,
        hiddenIds: overlayLens.hiddenIds,
        taskOverlays: shownLens.overlays,
        dimOthers: overlayLens.dimOthers,
      }),
      [layerState, festivalLayers, selectedPlaceId, selectedPlace, overlayLens, shownLens],
    ),
  );

  return { canvasOverlays: deferredCanvasOverlays, taskHeader: overlayLens.header };
}
