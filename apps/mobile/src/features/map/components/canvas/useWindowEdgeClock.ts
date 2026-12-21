import { useCallback, useMemo } from 'react';
import { useClock } from '@/platform/clock';
import { nextWindowEdge } from './window-edge.rules';
import type { DailyWindow } from '../../map-config.types';
import type { OpeningWindow } from '../../overlay.types';

export function useWindowEdgeClock(
  items: readonly { hours: OpeningWindow[] }[],
  layerWindows: readonly DailyWindow[],
): number {
  const hours = useMemo(() => items.flatMap((i) => i.hours), [items]);
  const nextEdge = useCallback((now: number) => nextWindowEdge(hours, layerWindows, now), [hours, layerWindows]);
  return useClock(nextEdge);
}
