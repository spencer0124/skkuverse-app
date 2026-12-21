import { useCallback, useMemo } from 'react';
import { useClock } from '@/platform/clock';
import { nextWindowBoundaryAfter } from '../../opening-hours.rules';
import type { OpeningWindow } from '../../overlay.types';

export function useOpeningHoursClock(items: readonly { hours: OpeningWindow[] }[]): number {
  const hours = useMemo(() => items.flatMap((i) => i.hours), [items]);
  const nextEdge = useCallback((now: number) => nextWindowBoundaryAfter(hours, now), [hours]);
  return useClock(nextEdge);
}
