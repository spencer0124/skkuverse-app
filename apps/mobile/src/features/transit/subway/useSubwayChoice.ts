import { useState } from 'react';
import {
  useSettingsStore,
  type SubwayDirectionKey,
} from '@skkuverse/shared';
import { toSubwayScreenChoice, type SubwayScreenChoice } from './subway.rules';
import type { SubwayLineArrivals } from './subway.types';

export function useSubwayChoice(
  station: string | undefined,
  lineParam: string | undefined,
  lines: readonly SubwayLineArrivals[] | undefined,
): {
  choice: SubwayScreenChoice | undefined;
  onSelectLine: (lineCode: string) => void;
  onSelectDirection: (lineCode: string, direction: SubwayDirectionKey) => void;
} {
  const saved = useSettingsStore((s) => (station ? s.subwayChoices[station] : undefined));
  const setLine = useSettingsStore((s) => s.setSubwayLine);
  const setDirection = useSettingsStore((s) => s.setSubwayDirection);
  const [lineTapped, setLineTapped] = useState(false);

  const choice = lines
    ? toSubwayScreenChoice(lines, { lineParam: lineTapped ? undefined : lineParam, saved })
    : undefined;

  return {
    choice,
    onSelectLine: (lineCode) => {
      if (!station) return;
      setLine(station, lineCode);
      setLineTapped(true);
    },
    onSelectDirection: (lineCode, direction) => {
      if (!station) return;
      setDirection(station, lineCode, direction);
    },
  };
}
