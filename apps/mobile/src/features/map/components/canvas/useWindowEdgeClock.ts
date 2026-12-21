import { useCallback, useMemo } from 'react';
import { useClock } from '@/platform/clock';
import { nextWindowEdge } from './window-edge.rules';
import { scheduledLayerWindows } from '../../layer-schedule.rules';
import type { MapLayerDef } from '../../map-config.types';
import type { OpeningWindow } from '../../overlay.types';

export function useWindowEdgeClock(
  items: readonly { hours: OpeningWindow[] }[],
  layers: readonly MapLayerDef[],
): number {
  const hours = useMemo(() => items.flatMap((i) => i.hours), [items]);
  const layerWindows = useMemo(() => scheduledLayerWindows(layers), [layers]);
  const nextEdge = useCallback((now: number) => nextWindowEdge(hours, layerWindows, now), [hours, layerWindows]);
  return useClock(nextEdge);
}
