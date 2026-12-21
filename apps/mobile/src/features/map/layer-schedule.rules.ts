import { MS_PER_DAY, MS_PER_MINUTE, msIntoKstDay, toMinutesOfDay } from '@skkuverse/shared';
import type { DailyWindow, MapLayerDef } from './map-config.types';

export function isDailyWindowOpen(w: DailyWindow, minutes: number): boolean {
  const start = toMinutesOfDay(w.start);
  const end = toMinutesOfDay(w.end);
  if (start === null || end === null) return false;
  return start <= end
    ? minutes >= start && minutes < end
    : minutes >= start || minutes < end;
}

export function nextDailyBoundaryAfter(
  windows: readonly DailyWindow[],
  now: number,
): number | null {
  const midnight = now - msIntoKstDay(now);
  let best: number | null = null;
  for (const w of windows) {
    for (const bound of [w.start, w.end]) {
      const minutes = toMinutesOfDay(bound);
      if (minutes === null) continue;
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
