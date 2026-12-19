import { useCallback, useMemo, useState } from 'react';
import type { AppLanguage } from '@skkuverse/shared';
import type { BuildingDetail } from '../building.types';
import type { FloorFocus } from './FloorGuide';
import { floorIndexOfName, floorIndexOfSpace, toFloorRows } from './floor-guide.rules';

export function useFloorGuideState(
  data: BuildingDetail,
  lang: AppLanguage,
  highlight: { spaceCd?: string; floor?: string },
) {
  const rows = useMemo(
    () => toFloorRows(data.floors, data.facilities, data.connections, lang),
    [data.floors, data.facilities, data.connections, lang],
  );
  const opened = floorIndexOfSpace(data.floors, highlight.spaceCd) ?? floorIndexOfName(data.floors, highlight.floor);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(opened);
  const [highlightSpaceCd, setHighlightSpaceCd] = useState(highlight.spaceCd);
  const [focus, setFocus] = useState<FloorFocus | null>(
    opened === null ? null : { floorIndex: opened, spaceCd: highlight.spaceCd ?? null, nonce: 0 },
  );

  const toggle = useCallback((index: number) => setExpandedIndex((current) => (current === index ? null : index)), []);

  /** WHY: a room opens its floor and is scrolled to; a floor with no room is scrolled to as it stands. */
  const reveal = useCallback((floorIndex: number, spaceCd: string | null) => {
    if (spaceCd !== null) setExpandedIndex(floorIndex);
    setHighlightSpaceCd(spaceCd ?? undefined);
    setFocus((current) => ({ floorIndex, spaceCd, nonce: (current?.nonce ?? 0) + 1 }));
  }, []);

  /** WHY: a focus is asked once, so a guide that mounts again, as after a search, does not scroll to an old one. */
  const consumeFocus = useCallback((nonce: number) => setFocus((current) => (current?.nonce === nonce ? null : current)), []);

  return { rows, expandedIndex, toggle, highlightSpaceCd, focus, reveal, consumeFocus };
}
