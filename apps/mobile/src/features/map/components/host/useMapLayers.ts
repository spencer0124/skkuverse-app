import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { layerLensOf } from '../../map-task.rules';
import { useMapStore } from '../../map.store';
import type { MapConfig, MapTabId } from '../../map-config.types';
import { tabDefaultFor, type LayerVisibilityInputs, type TabScope } from '../../layers.rules';

interface UseMapLayersInputs {
  tabScope: TabScope;
  mapConfig: MapConfig | null;
  activeTab: MapTabId;
  overrides: Readonly<Record<string, boolean>>;
}

export function useMapLayers({ tabScope, mapConfig, activeTab, overrides }: UseMapLayersInputs) {
  const stackLayers = useMapStore(useShallow((s) => s.tasks[s.activeTab].stack.map((e) => e.layers)));

  const stackLens = useMemo(() => layerLensOf(stackLayers), [stackLayers]);

  const tabDefaults = useMemo(
    () => ({
      map: tabDefaultFor(tabScope, 'map', mapConfig?.layers ?? []),
      transit: tabDefaultFor(tabScope, 'transit', mapConfig?.layers ?? []),
    }),
    [tabScope, mapConfig],
  );

  const tabDefault = tabDefaults[activeTab];

  const layerState = useMemo<LayerVisibilityInputs>(
    () => ({ stackLens, userToggles: overrides, tabDefault }),
    [overrides, stackLens, tabDefault],
  );

  return { layerState };
}
