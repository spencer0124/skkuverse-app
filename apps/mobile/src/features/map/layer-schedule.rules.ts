import { MS_PER_DAY, MS_PER_MINUTE, msIntoKstDay } from '@skkuverse/shared';
import type { DailyWindow, MapLayerDef } from './map-config.types';

export function isDailyWindowOpen({ startMinutes, endMinutes }: DailyWindow, minutes: number): boolean {
  return startMinutes <= endMinutes
    ? minutes >= startMinutes && minutes < endMinutes
    : minutes >= startMinutes || minutes < endMinutes;
}

export function nextDailyBoundaryAfter(
  windows: readonly DailyWindow[],
  now: number,
): number | null {
  const midnight = now - msIntoKstDay(now);
  let best: number | null = null;
  for (const w of windows) {
    for (const minutes of [w.startMinutes, w.endMinutes]) {
      let at = midnight + minutes * MS_PER_MINUTE;
      if (at <= now) at += MS_PER_DAY;
      if (best === null || at < best) best = at;
    }
  }
  return best;
}

export function scheduledLayerWindows(layers: readonly MapLayerDef[]): DailyWindow[] {
  return layers.flatMap((l) => (l.defaultVisibleWhen?.kind === 'scheduled' ? l.defaultVisibleWhen.windows : []));
}
