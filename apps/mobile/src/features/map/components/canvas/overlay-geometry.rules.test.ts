import { describe, expect, it } from 'vitest';
import { toNaverCoords, toPolygonGeometry, withAlpha, zoneFillColor } from './overlay-geometry.rules';

const CCW_SQUARE = [
  { lat: 0, lng: 0 },
  { lat: 0, lng: 10 },
  { lat: 10, lng: 10 },
  { lat: 10, lng: 0 },
  { lat: 0, lng: 0 },
];

describe('toNaverCoords — the rename, and nothing else', () => {
  it('renames lat and lng to the SDK spelling, in order', () => {
    expect(toNaverCoords([{ lat: 37.29, lng: 126.97 }])).toStrictEqual([
      { latitude: 37.29, longitude: 126.97 },
    ]);
  });

  it('preserves sequence, which is the whole meaning of a line', () => {
    const out = toNaverCoords([
      { lat: 1, lng: 1 },
      { lat: 2, lng: 2 },
      { lat: 3, lng: 3 },
    ]);
    expect(out.map((c) => c.latitude)).toStrictEqual([1, 2, 3]);
  });

  it('returns a fresh array, so a caller may reverse it in place', () => {
    const input = [{ lat: 1, lng: 1 }];
    const out = toNaverCoords(input);
    out.reverse();
    expect(input.length).toBe(1);
  });
});

describe('toPolygonGeometry — the unconditional reversal', () => {
  it('reverses the exterior ring, because the SDK wants the opposite winding', () => {
    const { coords } = toPolygonGeometry([CCW_SQUARE])!;
    expect(coords.map((c) => [c.latitude, c.longitude])).toStrictEqual([
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
        [0, 0],
      ]);
  });

  it('leaves the ring closed after reversing it', () => {
    const { coords } = toPolygonGeometry([CCW_SQUARE])!;
    expect(coords[0]).toStrictEqual(coords[coords.length - 1]);
  });

  it('reverses holes too, which are wound the other way to begin with', () => {
    const hole = [
      { lat: 2, lng: 2 },
      { lat: 2, lng: 4 },
      { lat: 4, lng: 4 },
      { lat: 2, lng: 2 },
    ];
    const { holes } = toPolygonGeometry([CCW_SQUARE, hole])!;
    expect(holes.length).toBe(1);
    expect(holes[0]!.map((c) => [c.latitude, c.longitude])).toStrictEqual([
      [2, 2],
      [4, 4],
      [2, 4],
      [2, 2],
    ]);
  });

  it('takes rings[0] as the exterior and everything after it as holes', () => {
    const hole = [
      { lat: 2, lng: 2 },
      { lat: 2, lng: 4 },
      { lat: 4, lng: 4 },
      { lat: 2, lng: 2 },
    ];
    const { coords, holes } = toPolygonGeometry([CCW_SQUARE, hole, hole])!;
    expect(coords.length).toBe(CCW_SQUARE.length);
    expect(holes.length).toBe(2);
  });

  it('gives a solid zone an empty holes list rather than undefined', () => {
    expect(toPolygonGeometry([CCW_SQUARE])!.holes).toStrictEqual([]);
  });

  it('answers null for a polygon with no rings, rather than drawing nothing quietly', () => {
    expect(toPolygonGeometry([])).toBe(null);
  });
});

describe('withAlpha — the fill the SDK would otherwise paint opaque black', () => {
  it('composes a six-digit hex and an opacity into eight digits', () => {
    expect(withAlpha('#3182F6', 0.5)).toBe('#3182F680');
  });

  it('reads 1 as fully opaque and 0 as fully transparent', () => {
    expect(withAlpha('#3182F6', 1)).toBe('#3182F6ff');
    expect(withAlpha('#3182F6', 0)).toBe('#3182F600');
  });

  it('carries the festival opacities the server actually sends', () => {
    expect(withAlpha('#F04452', 0.18)).toBe('#F044522e');
    expect(withAlpha('#F04452', 0.12)).toBe('#F044521f');
  });

  it('expands a three-digit hex before appending the alpha', () => {
    expect(withAlpha('#abc', 0.5)).toBe('#aabbcc80');
  });

  it('leaves the colour alone when no opacity was sent', () => {
    expect(withAlpha('#3182F6', undefined)).toBe('#3182F6');
  });

  it('leaves a colour it cannot decompose alone rather than mangling it', () => {
    expect(withAlpha('transparent', 0.5)).toBe('transparent');
    expect(withAlpha('#3182F680', 0.5)).toBe('#3182F680');
  });

  it('clamps an out-of-range opacity instead of emitting a bad byte', () => {
    expect(withAlpha('#3182F6', 2)).toBe('#3182F6ff');
    expect(withAlpha('#3182F6', -1)).toBe('#3182F600');
    expect(withAlpha('#3182F6', NaN)).toBe('#3182F6');
  });
});

describe('zoneFillColor — a zone never hides what sits inside it', () => {
  it('fills a zone whose layer sends no opacity at the campus outline opacity, not opaque', () => {
    expect(zoneFillColor('#3182F6', undefined)).toBe('#3182F61f');
  });

  it('keeps the opacity the layer sends', () => {
    expect(zoneFillColor('#F04452', 0.18)).toBe('#F044522e');
  });
});
