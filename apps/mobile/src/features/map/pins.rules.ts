import { isOpenNow, nextOpeningAfter } from './opening-hours.rules';
import type { FestivalLayerIds } from './layers.rules';
import type { MapOverlay, MarkerOverlay, OpeningWindow } from './overlay.types';

export interface PinCandidate {
  id: string;
  lat: number;
  lng: number;
  hours: OpeningWindow[];
  order: number;
  pinPriority: number;
}

const COLLISION_COORD_DECIMALS = 6;

function coordKey(m: PinCandidate): string {
  return `${m.lat.toFixed(COLLISION_COORD_DECIMALS)},${m.lng.toFixed(COLLISION_COORD_DECIMALS)}`;
}

function beats(
  a: PinCandidate,
  b: PinCandidate,
  now: number,
  selectedId: string | null,
): boolean {
  const aSel = selectedId !== null && a.id === selectedId;
  const bSel = selectedId !== null && b.id === selectedId;
  if (aSel !== bSel) return aSel;

  const aOpen = isOpenNow(a.hours, now);
  const bOpen = isOpenNow(b.hours, now);
  if (aOpen !== bOpen) return aOpen;

  if (a.pinPriority !== b.pinPriority) return a.pinPriority > b.pinPriority;

  const aNext = nextOpeningAfter(a.hours, now);
  const bNext = nextOpeningAfter(b.hours, now);
  if (aNext !== bNext) {
    if (aNext === null) return false;
    if (bNext === null) return true;
    return aNext < bNext;
  }

  if (a.order !== b.order) return a.order < b.order;
  return a.id < b.id;
}

export function resolvePinCollisions<T extends PinCandidate>(
  markers: readonly T[],
  now: number,
  selectedId: string | null = null,
): T[] {
  const winners = new Map<string, T>();
  for (const m of markers) {
    const key = coordKey(m);
    const held = winners.get(key);
    if (held === undefined || beats(m, held, now, selectedId)) winners.set(key, m);
  }
  const drawn = new Set<T>(winners.values());
  return markers.filter((m) => drawn.has(m));
}

export function drawnFestivalPins(
  overlays: readonly MapOverlay[],
  festivalLayers: FestivalLayerIds,
  now: number,
  selectedId: string | null,
): ReadonlySet<MarkerOverlay> {
  const pins = overlays.filter((o): o is MarkerOverlay => o.kind === 'marker' && festivalLayers.has(o.layerId));
  return new Set(resolvePinCollisions(pins, now, selectedId));
}
