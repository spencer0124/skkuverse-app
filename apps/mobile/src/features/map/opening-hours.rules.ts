import type { OpeningWindow } from './overlay.types';
import { toEpochMs } from '@skkuverse/shared';

export { toEpochMs } from '@skkuverse/shared';

function isWindowOpen(w: OpeningWindow, now: number): boolean {
  const start = toEpochMs(w.startAt);
  const end = toEpochMs(w.endAt);
  if (start !== null && now < start) return false;
  if (end !== null && now >= end) return false;
  return true;
}

export function isOpenNow(hours: readonly OpeningWindow[], now: number): boolean {
  if (hours.length === 0) return true;
  return hours.some((w) => isWindowOpen(w, now));
}

export function nextOpeningAfter(
  hours: readonly OpeningWindow[],
  now: number,
): number | null {
  let earliest: number | null = null;
  for (const w of hours) {
    const start = toEpochMs(w.startAt);
    if (start === null || start <= now) continue;
    if (earliest === null || start < earliest) earliest = start;
  }
  return earliest;
}

export function nextWindowBoundaryAfter(
  hours: readonly OpeningWindow[],
  now: number,
): number | null {
  let earliest: number | null = null;
  for (const w of hours) {
    for (const iso of [w.startAt, w.endAt]) {
      const t = toEpochMs(iso);
      if (t === null || t <= now) continue;
      if (earliest === null || t < earliest) earliest = t;
    }
  }
  return earliest;
}

export function currentOpenRun(
  hours: readonly OpeningWindow[],
  now: number,
): { until: number | null } | null {
  const active = hours.find((w) => toEpochMs(w.startAt) !== null && isWindowOpen(w, now));
  if (!active) return null;
  let until = toEpochMs(active.endAt);
  for (let i = 0; until !== null && i < hours.length; i++) {
    const end = until;
    const next = hours.find((w) => toEpochMs(w.startAt) === end);
    if (!next) break;
    until = toEpochMs(next.endAt);
  }
  return { until };
}

export const MAX_TIMEOUT_MS = 2_147_483_647;
