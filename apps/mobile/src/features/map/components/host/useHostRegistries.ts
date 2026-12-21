import { useCallback, useMemo, useRef, useState } from 'react';
import type { MapTabId } from '../../map-config.types';
import type { FedPlaceKind, MapPlace } from '../../overlay.types';
import type { MapOverlayLens } from '../../sheet-stack.types';
import type { PublishedLens } from '../../sheet-lens.rules';
import type { MapSheetViewTable } from '../../sheet-views.types';
import type { FedPlaces, MapRegistry, MapRootSheets, MapSheetActions } from '../../map-host.types';

export function useHostRegistries(views: Partial<MapSheetViewTable>, rootSheets: MapRootSheets) {
  const [coveredTabs, setCoveredTabs] = useState<Partial<Record<MapTabId, boolean>>>({});

  const publishCoversTabBar = useCallback((forTab: MapTabId, covers: boolean) => {
    setCoveredTabs((prev) => (prev[forTab] === covers ? prev : { ...prev, [forTab]: covers }));
  }, []);

  const sheetActions = useRef<Partial<Record<MapTabId, MapSheetActions>>>({});

  const pendingReveal = useRef(new Set<MapTabId>());

  const registerSheetActions = useCallback((forTab: MapTabId, actions: MapSheetActions | null) => {
    if (!actions) {
      delete sheetActions.current[forTab];
      return;
    }
    sheetActions.current[forTab] = actions;
    if (pendingReveal.current.delete(forTab)) actions.lowerToReveal();
  }, []);

  const lowerToReveal = useCallback((forTab: MapTabId) => {
    const actions = sheetActions.current[forTab];
    if (actions) actions.lowerToReveal();
    else pendingReveal.current.add(forTab);
  }, []);

  const [fedPlaces, setFedPlaces] = useState<FedPlaces>({});

  const [lenses, setLenses] = useState<ReadonlyMap<string, PublishedLens>>(new Map());

  const publishLens = useCallback((tab: MapTabId, entryId: number, lens: MapOverlayLens | null) => {
    setLenses((prev) => {
      const key = `${tab}:${entryId}`;
      if (!lens && !prev.has(key)) return prev;
      const next = new Map(prev);
      if (lens) next.set(key, { tab, entryId, lens });
      else next.delete(key);
      return next;
    });
  }, []);

  const publishPlaces = useCallback((kind: FedPlaceKind, served: readonly MapPlace[] | null) => {
    setFedPlaces((prev) => {
      if (!served && !prev[kind]) return prev;
      const next = { ...prev };
      if (served) next[kind] = new Map(served.map((p) => [p.id, p]));
      else delete next[kind];
      return next;
    });
  }, []);

  const registry = useMemo<MapRegistry>(
    () => ({
      views,
      rootSheets,
      publishCoversTabBar,
      registerSheetActions,
      publishLens,
      publishPlaces,
    }),
    [views, rootSheets, publishCoversTabBar, registerSheetActions, publishLens, publishPlaces],
  );

  return { registry, coveredTabs, lowerToReveal, fedPlaces, lenses };
}
