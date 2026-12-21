export interface ParsedMapPlaceRef {
  /** Null for a bare id, which resolves as an event place. */
  kind: PlaceKind | null;
  placeId: string;
}

export interface MapPlaceRef extends ParsedMapPlaceRef {
  highlightSpaceCd?: string;
}

const PLACE_REF_RE = /^(?:([a-z0-9_]+):)?([a-z0-9-]+)$/;

const PLACE_KINDS = ['skku_building', 'event', 'bus_stop', 'subway_station'] as const;

export type PlaceKind = (typeof PLACE_KINDS)[number];

export function parseMapPlaceRef(value: unknown): ParsedMapPlaceRef | null {
  if (typeof value !== 'string' || /\s/.test(value)) return null;
  const match = PLACE_REF_RE.exec(value);
  const rawKind = match?.[1];
  const placeId = match?.[2];
  if (!placeId) return null;
  if (rawKind === undefined) return { kind: null, placeId };
  const kind = PLACE_KINDS.find((k) => k === rawKind);
  return kind ? { kind, placeId } : null;
}
