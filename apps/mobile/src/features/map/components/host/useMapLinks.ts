import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { logMapPlaceNotFound } from '@/platform/analytics';
import type { ChipSource } from '@/platform/analytics.types';
import { devLog } from '@/platform/dev-log';
import { buildingDetailQueryOptions } from '../../building/building.client';
import { toPlaceCamera } from '../../camera-targets.rules';
import { chipOfTap } from '../../chips.rules';
import { CAMERA_LEAD_MS, PLACE_LINK_ABANDON_MS, PRESENT_AFTER_MS } from '../../map-links.constants';
import { decideLinkArrival, fedKindOf, fedPlaceLayers, toPlaceRequest, toSheetRequest, topmostEntry } from '../../map-task.rules';
import { closeSheet, pendingMapChipLink, pendingMapPlaceLink } from '../../map.service';
import { useMapStore } from '../../map.store';
import type { FedPlaceKind } from '../../overlay.types';
import type { LayerLens } from '../../map-config.types';
import type { MapSheetRequest, MapSheetRequestOf, PageOrigin, PlaceSource } from '../../sheet-stack.types';
import { useMapCommands } from '../../useMapCommands';
import { useMapRegistry } from '../../useMapRegistry';
import { useMapTask } from '../../useMapTask';
import { useMapWorld } from '../../useMapWorld';
import { useSearchedBuilding } from '../../useSearchedBuilding';

export function useMapLinks(): void {
  const { mapConfig, tabScope, eventPlaces, fedPlaces } = useMapWorld();
  const { views } = useMapRegistry();
  const { moveTo, runChip } = useMapCommands();
  const { select, push } = useMapTask('map');
  const queryClient = useQueryClient();

  const openPlace = useCallback(
    (request: MapSheetRequest, layers?: LayerLens, origin?: PageOrigin) =>
      origin ? push(request, layers, origin) : select(request, layers),
    [push, select],
  );

  const [pendingPlace, setPendingPlace] = useState<{ placeId: string; source: PlaceSource; origin?: PageOrigin } | null>(
    null,
  );
  const [pendingBuilding, setPendingBuilding] = useState<{
    request: MapSheetRequestOf<'skku_building'>;
    origin?: PageOrigin;
  } | null>(null);
  const [pendingFed, setPendingFed] = useState<{
    request: MapSheetRequest;
    kind: FedPlaceKind;
    placeId: string;
    origin?: PageOrigin;
  } | null>(null);

  const prefetchBuilding = useCallback(
    (skkuId: number) => {
      void queryClient.prefetchQuery(buildingDetailQueryOptions(skkuId));
    },
    [queryClient],
  );

  useEffect(() => {
    const tryConsume = () => {
      const p = pendingMapPlaceLink.consume('map');
      if (!p) return;
      const { origin } = p;
      if (origin) {
        devLog('map.placeFromPage', { placeId: p.placeId });
      } else if (decideLinkArrival(p.source) === 'startOver') {
        closeSheet('map', { kind: 'linkArrival' });
      } else {
        const open = topmostEntry(useMapStore.getState().tasks.map, 'event');
        if (open) closeSheet('map', { kind: 'linkArrival', id: open.id });
      }
      const request = toSheetRequest(p, views);
      const fed = fedKindOf(p.kind);
      if (!request) return;
      if (request.kind === 'skku_building') {
        prefetchBuilding(Number(request.placeId));
        setPendingBuilding({ request, origin });
      } else if (request.kind === 'event') {
        setPendingPlace({ placeId: request.placeId, source: request.source, origin });
      } else if (fed && views[fed]?.layersFromFeed) {
        setPendingFed({ request, kind: fed, placeId: p.placeId, origin });
      } else {
        openPlace(request, undefined, origin);
      }
    };
    tryConsume();
    return pendingMapPlaceLink.subscribe(tryConsume);
  }, [openPlace, prefetchBuilding, views]);

  const [pendingChip, setPendingChip] = useState<{ chipId: string; source: ChipSource } | null>(null);
  useEffect(() => {
    const take = () => {
      const link = pendingMapChipLink.consume();
      if (link) setPendingChip(link);
    };
    take();
    return pendingMapChipLink.subscribe(take);
  }, []);

  const activeTab = useMapStore((s) => s.activeTab);
  useEffect(() => {
    if (!pendingChip) return;
    if (!mapConfig || activeTab !== 'map') {
      const abandon = setTimeout(() => {
        devLog('map.chipLinkAbandoned', { chipId: pendingChip.chipId });
        setPendingChip(null);
      }, PLACE_LINK_ABANDON_MS);
      return () => clearTimeout(abandon);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the link consumed once the config can name the chip
    setPendingChip(null);
    const chip = chipOfTap(tabScope, 'map', mapConfig.chips, pendingChip.chipId);
    if (!chip) {
      devLog('map.chipLinkNotFound', { chipId: pendingChip.chipId });
      return;
    }
    runChip(chip, pendingChip.source);
  }, [pendingChip, mapConfig, activeTab, tabScope, runChip]);

  const pendingFeed = pendingFed ? fedPlaces[pendingFed.kind] : undefined;
  useEffect(() => {
    if (!pendingFed) return;
    const layers = fedPlaceLayers(pendingFeed, pendingFed.placeId);
    if (layers === null) {
      const abandon = setTimeout(() => {
        devLog('map.fedLinkAbandoned', { kind: pendingFed.kind, placeId: pendingFed.placeId });
        setPendingFed(null);
      }, PLACE_LINK_ABANDON_MS);
      return () => clearTimeout(abandon);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the link consumed once the feed has served the places
    setPendingFed(null);
    openPlace(pendingFed.request, layers, pendingFed.origin);
  }, [pendingFed, pendingFeed, openPlace]);

  useSearchedBuilding('map');

  useEffect(() => {
    if (!pendingBuilding || !mapConfig) return;
    const timer = setTimeout(() => {
      openPlace(pendingBuilding.request, undefined, pendingBuilding.origin);
      setPendingBuilding(null);
    }, PRESENT_AFTER_MS);
    return () => clearTimeout(timer);
  }, [pendingBuilding, mapConfig, openPlace]);

  useEffect(() => {
    if (!pendingPlace) return;

    const abandon = setTimeout(() => setPendingPlace(null), PLACE_LINK_ABANDON_MS);
    if (!eventPlaces.settled) return () => clearTimeout(abandon);
    clearTimeout(abandon);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the link consumed once the async marker fetch settles; the camera and sheet it drives are native
    setPendingPlace(null);
    const place = eventPlaces.byId.get(pendingPlace.placeId);
    if (!place) {
      devLog('campus.placeNotFound', { placeId: pendingPlace.placeId });
      logMapPlaceNotFound({ placeId: pendingPlace.placeId });
      return;
    }

    setTimeout(() => moveTo(toPlaceCamera(mapConfig, place), { request: 'sheet' }), CAMERA_LEAD_MS);
    const request = toPlaceRequest(place, pendingPlace.source);
    const { origin } = pendingPlace;
    setTimeout(() => openPlace(request, undefined, origin), PRESENT_AFTER_MS);
  }, [pendingPlace, eventPlaces.settled, eventPlaces.byId, moveTo, mapConfig, openPlace]);
}
