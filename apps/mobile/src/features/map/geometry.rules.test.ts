import { describe, it, expect } from 'vitest';
import { toLatLng, toLatLngs, toRings, overlayAnchor } from './geometry.rules';
import type { LinearRing, LineString, MapOverlay } from './overlay.types';

const SUSEON = { lat: 37.587361, lng: 126.994479 };

const base = {
  id: 'x',
  layerId: 'l1',
  campus: 'hssc' as const,
  text: { ko: 'ㄱ', en: 'a' },
  subtitle: null,
  hours: [],
  fields: [],
  actions: [],
  order: 0,
  facets: {},
  orderByOption: {},
  tap: null,
};

const marker = (lat: number, lng: number): MapOverlay => ({
  ...base,
  kind: 'marker',
  lat,
  lng,
  pinPriority: 0,
  locationAccuracy: 'exact',
});

const polygon = (rings: [LinearRing, ...LinearRing[]]): MapOverlay => ({
  ...base,
  kind: 'polygon',
  rings,
});

const path = (line: LineString): MapOverlay => ({
  ...base,
  kind: 'path',
  line,
});

describe('toLatLng — the wire is [lng, lat], and only here', () => {
  it('reads longitude first, latitude second', () => {
    expect(toLatLng([SUSEON.lng, SUSEON.lat])).toEqual(SUSEON);
  });

  it('rejects a transposed Seoul pair instead of drawing it in the sea', () => {
    expect(toLatLng([SUSEON.lat, SUSEON.lng])).toBeNull();
  });

  it('accepts the bounds themselves', () => {
    expect(toLatLng([180, 90])).toEqual({ lat: 90, lng: 180 });
    expect(toLatLng([-180, -90])).toEqual({ lat: -90, lng: -180 });
  });

  it('keeps Null Island, which is a real position', () => {
    expect(toLatLng([0, 0])).toEqual({ lat: 0, lng: 0 });
  });

  it('drops a null coordinate rather than coercing it to Null Island', () => {
    expect(toLatLng([null, 37.5])).toBeNull();
    expect(toLatLng([126.9, null])).toBeNull();
  });

  it('drops a value that is not a finite number', () => {
    expect(toLatLng(['126.9', '37.5'])).toBeNull();
    expect(toLatLng([NaN, 37.5])).toBeNull();
    expect(toLatLng([Infinity, 37.5])).toBeNull();
  });

  it('drops anything that is not a position at all', () => {
    expect(toLatLng(undefined)).toBeNull();
    expect(toLatLng(null)).toBeNull();
    expect(toLatLng([126.9])).toBeNull();
    expect(toLatLng({ lat: 37.5, lng: 126.9 })).toBeNull();
  });

  it('ignores a third element, which RFC 7946 allows as altitude', () => {
    expect(toLatLng([126.9, 37.5, 120])).toEqual({ lat: 37.5, lng: 126.9 });
  });
});

describe('overlayAnchor — one point per overlay, whatever its geometry', () => {
  it('gives a marker its own position, exactly', () => {
    expect(overlayAnchor(marker(SUSEON.lat, SUSEON.lng))).toEqual(SUSEON);
  });

  it('centres a polygon on its exterior ring', () => {
    const ring: LinearRing = [
      { lat: 10, lng: 20 },
      { lat: 10, lng: 40 },
      { lat: 30, lng: 40 },
      { lat: 30, lng: 20 },
      { lat: 10, lng: 20 },
    ];
    expect(overlayAnchor(polygon([ring]))).toEqual({ lat: 20, lng: 30 });
  });

  it('is not skewed by the repeated position that closes a ring', () => {
    const square: LinearRing = [
      { lat: 0, lng: 0 },
      { lat: 0, lng: 10 },
      { lat: 10, lng: 10 },
      { lat: 10, lng: 0 },
      { lat: 0, lng: 0 },
    ];
    expect(overlayAnchor(polygon([square]))).toEqual({ lat: 5, lng: 5 });
  });

  it('ignores holes, which cannot move where a zone is', () => {
    const outer: LinearRing = [
      { lat: 0, lng: 0 },
      { lat: 0, lng: 10 },
      { lat: 10, lng: 10 },
      { lat: 0, lng: 0 },
    ];
    const hole: LinearRing = [
      { lat: 100, lng: 100 },
      { lat: 100, lng: 101 },
      { lat: 101, lng: 101 },
      { lat: 100, lng: 100 },
    ];
    expect(overlayAnchor(polygon([outer, hole]))).toEqual({ lat: 5, lng: 5 });
  });

  it('centres a path on its extent, not on its middle vertex', () => {
    const line: LineString = [
      { lat: 0, lng: 0 },
      { lat: 1, lng: 1 },
      { lat: 2, lng: 2 },
      { lat: 20, lng: 20 },
    ];
    expect(overlayAnchor(path(line))).toEqual({ lat: 10, lng: 10 });
  });
});

describe('toLatLngs and toRings: a sequence converts all or nothing', () => {
  const A = [126.99, 37.58];
  const B = [126.98, 37.59];
  const C = [126.97, 37.58];

  it('converts every position of a sequence at least `min` long', () => {
    expect(toLatLngs([A, B], 2)).toEqual([
      { lat: 37.58, lng: 126.99 },
      { lat: 37.59, lng: 126.98 },
    ]);
  });

  it.each([
    ['one unreadable position', [A, [37.58, 126.99]]],
    ['a sequence shorter than min', [A]],
    ['a non-list', 'A'],
  ])('reads %s as nothing', (_label, raw) => {
    expect(toLatLngs(raw, 2)).toBeNull();
  });

  it('keeps a closed ring of four positions, and reads a ring of three or a bad ring as no polygon', () => {
    expect(toRings([[A, B, C, A]])).toHaveLength(1);
    expect(toRings([[A, B, A]])).toBeNull();
    expect(toRings([[A, B, C, A], [A, B]])).toBeNull();
    expect(toRings([])).toBeNull();
  });
});
