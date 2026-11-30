import { useMemo } from 'react';
import { toBuildingCounts } from './building-week.rules';
import { useBuildingWeek } from './useBuildingWeek';

const NO_COUNTS: ReadonlyMap<string, number> = new Map();

/** WHY: keyed by `String(skkuId)`, the marker id the building layer reads; empty until the week is in. */
export function useBuildingWeekCounts(enabled: boolean): ReadonlyMap<string, number> {
  const { data } = useBuildingWeek(enabled);
  return useMemo(() => (data === undefined ? NO_COUNTS : toBuildingCounts(data)), [data]);
}
