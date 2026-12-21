import { useCallback, useMemo } from 'react';
import { useClock } from '@/platform/clock';
import { nextWindowEdge } from './window-edge.rules';
import type { DailyWindow } from '../../map-config.types';
import type { OpeningWindow } from '../../overlay.types';

interface HasHours {
  hours: OpeningWindow[];
}

const NO_DAILY_WINDOWS: readonly DailyWindow[] = [];

export function useWindowEdgeClock(
  items: readonly HasHours[],
  dailyWindows: readonly DailyWindow[] = NO_DAILY_WINDOWS,
): number {
  const hours = useMemo(() => items.flatMap((i) => i.hours), [items]);
  const nextEdge = useCallback((now: number) => nextWindowEdge(hours, dailyWindows, now), [hours, dailyWindows]);
  return useClock(nextEdge);
}
