import type { LatLng } from '@skkuverse/shared';
import type { LinearRing, LineString, MapOverlay } from './overlay.types';

const MIN_LINE_POSITIONS = 2;
const MIN_RING_POSITIONS = 4;

export function toLatLng(raw: unknown): LatLng | null {
  if (!Array.isArray(raw) || raw.length < 2) return null;
  const [lng, lat] = raw as unknown[];
  if (typeof lat !== 'number' || !Number.isFinite(lat)) return null;
  if (typeof lng !== 'number' || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

export function toLatLngs(raw: unknown, min: number): LatLng[] | null {
  if (!Array.isArray(raw) || raw.length < min) return null;
  const out: LatLng[] = [];
  for (const position of raw) {
    const point = toLatLng(position);
    if (point === null) return null;
    out.push(point);
  }
  return out;
}

function isLineString(points: LatLng[]): points is LineString {
  return points.length >= MIN_LINE_POSITIONS;
}

function isLinearRing(points: LatLng[]): points is LinearRing {
  return points.length >= MIN_RING_POSITIONS;
}

export function toLine(raw: unknown): LineString | null {
  const points = toLatLngs(raw, MIN_LINE_POSITIONS);
  return points !== null && isLineString(points) ? points : null;
}

export function toRings(raw: unknown): [LinearRing, ...LinearRing[]] | null {
  if (!Array.isArray(raw)) return null;
  const rings: LinearRing[] = [];
  for (const ring of raw) {
    const points = toLatLngs(ring, MIN_RING_POSITIONS);
    if (points === null || !isLinearRing(points)) return null;
    rings.push(points);
  }
  const [exterior, ...holes] = rings;
  return exterior ? [exterior, ...holes] : null;
}

export function overlayAnchor(overlay: MapOverlay): LatLng {
  switch (overlay.kind) {
    case 'marker':
      return { lat: overlay.lat, lng: overlay.lng };
    case 'polygon':
      return bboxCenter(overlay.rings[0]);
    case 'path':
      return bboxCenter(overlay.line);
  }
}

function bboxCenter(points: readonly [LatLng, ...LatLng[]]): LatLng {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const { lat, lng } of points) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return { lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2 };
}
