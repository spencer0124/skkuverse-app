import { useMemo } from 'react';
import { toBuildingCounts } from './building-day.rules';
import { useBuildingDay } from './useBuildingDay';

const NO_COUNTS: ReadonlyMap<string, number> = new Map();

/** WHY: keyed by `String(skkuId)`, the marker id the building layer reads; empty until the day is in. */
export function useBuildingDayCounts(enabled: boolean): ReadonlyMap<string, number> {
  const { data } = useBuildingDay(enabled);
  return useMemo(() => (data === undefined ? NO_COUNTS : toBuildingCounts(data)), [data]);
}
