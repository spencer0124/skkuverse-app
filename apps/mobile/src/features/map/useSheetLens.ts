import { useEffect } from 'react';
import { useMapStore } from './map.store';
import type { MapTabId } from './map-config.types';
import type { MapOverlayLens } from './sheet-stack.types';
import { useMapRegistry } from './useMapRegistry';

export function useSheetLens(tab: MapTabId, entryId: number, lens: MapOverlayLens | null): void {
  const { publishLens } = useMapRegistry();
  useEffect(() => {
    publishLens(tab, entryId, lens);
    return () => {
      const onStack = useMapStore.getState().tasks[tab].stack.some((e) => e.id === entryId);
      if (!onStack) publishLens(tab, entryId, null);
    };
  }, [publishLens, tab, entryId, lens]);
}
