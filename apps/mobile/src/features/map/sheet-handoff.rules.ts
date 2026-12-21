import type { MapDetent } from './sheet-detents.constants';

export interface SheetHandoff {
  level: MapDetent | 'closed';
  restoreTo: MapDetent | null;
  waiting: boolean;
}

export const IDLE_HANDOFF: SheetHandoff = { level: 'min', restoreTo: null, waiting: false };

/** gorhom's closed index is exactly -1. */
const CLOSED_INDEX = -1 + 1e-3;

export function isClosedAt(liveIndex: number): boolean {
  return liveIndex <= CLOSED_INDEX;
}

export function requestHandoff(
  s: SheetHandoff,
  live: { closed: boolean; nearest: MapDetent },
): {
  state: SheetHandoff;
  close: boolean;
  present: boolean;
} {
  if (live.closed) {
    return { state: { ...s, waiting: false }, close: false, present: true };
  }
  const current = s.level !== 'closed' ? s.level : live.nearest;
  return {
    state: { ...s, restoreTo: s.restoreTo ?? current, waiting: true },
    close: true,
    present: false,
  };
}


export function sheetSettled(
  s: SheetHandoff,
  level: MapDetent | 'closed',
): { state: SheetHandoff; present: boolean } {
  const present = level === 'closed' && s.waiting;
  return { state: { ...s, level, waiting: present ? false : s.waiting }, present };
}

export function releaseHandoff(s: SheetHandoff): {
  state: SheetHandoff;
  snapTo: MapDetent | null;
} {
  const snapTo = s.restoreTo;
  return {
    state: { level: snapTo ?? s.level, restoreTo: null, waiting: false },
    snapTo,
  };
}
