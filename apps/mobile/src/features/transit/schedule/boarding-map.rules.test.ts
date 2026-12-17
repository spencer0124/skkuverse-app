/**
 * Boarding map card geometry.
 * The walking path is 정자역 3번 출구 from the server's stop catalog
 * (skkuverse-server PR #204, 2026-10-08; served as `map` since `fa2fd86`).
 */

import { describe, expect, it } from 'vitest';
import {
  ARROW_GAP_PT,
  ARROW_HEAD_PT,
  EXIT_DIAMETER_PT,
  MAX_CARD_ZOOM,
  arrowGapPt,
  cardPoints,
  describeMap,
  fitCamera,
  layoutCard,
  toCardPoint,
  trimEnd,
  type CardCamera,
  type CardMap,
  type CardPoint,
  type LatLng,
} from './boarding-map.rules';

const CARD_W = 335;
const CARD_H = 180;
const PADDING = 36;

const JEONGJA: LatLng[] = [
  { lat: 37.365922, lng: 127.107774 },
  { lat: 37.365882, lng: 127.107844 },
  { lat: 37.365712, lng: 127.107844 },
  { lat: 37.365699, lng: 127.107876 },
  { lat: 37.365581, lng: 127.107876 },
  { lat: 37.365499, lng: 127.107906 },
];

const STOP = JEONGJA[5];

function exitMarker(overrides: Partial<CardMap['markers'][number]> = {}): CardMap['markers'][number] {
  return { id: 'exit3', label: 'Exit 3', number: 3, coords: JEONGJA[0], ...overrides };
}

function cardMap(overrides: Partial<CardMap> = {}): CardMap {
  return { markers: [], paths: [], ...overrides };
}

const BOARDING = cardMap({
  markers: [exitMarker()],
  paths: [{ from: 'exit3', to: 'stop', points: JEONGJA }],
});
const DROP_OFF = cardMap({
  markers: [exitMarker()],
  paths: [{ from: 'stop', to: 'exit3', points: [...JEONGJA].reverse() }],
});
const PIN_ONLY = cardMap();

function distance(a: CardPoint, b: CardPoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function lengthOf(path: readonly CardPoint[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += distance(path[i - 1], path[i]);
  return total;
}

function midpoint(a: CardPoint, b: CardPoint): CardPoint {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function unit(from: CardPoint, to: CardPoint): CardPoint {
  const d = distance(from, to);
  return { x: (to.x - from.x) / d, y: (to.y - from.y) / d };
}

function expectPoint(actual: CardPoint, expected: CardPoint): void {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
}

function project(points: readonly LatLng[], camera: CardCamera): CardPoint[] {
  return points.map((p) => toCardPoint(p, camera, CARD_W, CARD_H));
}

function layoutOf(map: CardMap, stop: LatLng = STOP) {
  const camera = fitCamera(cardPoints(stop, map), CARD_W, CARD_H, PADDING);
  return { camera, layout: layoutCard(stop, map, camera, CARD_W, CARD_H) };
}

describe('toCardPoint', () => {
  const camera: CardCamera = { latitude: 37.3659, longitude: 127.1078, zoom: 17 };

  it('puts the camera centre at the middle of the card', () => {
    expectPoint(
      toCardPoint({ lat: camera.latitude, lng: camera.longitude }, camera, CARD_W, CARD_H),
      { x: CARD_W / 2, y: CARD_H / 2 },
    );
  });

  it('draws north up and east right', () => {
    const north = toCardPoint({ lat: camera.latitude + 0.0005, lng: camera.longitude }, camera, CARD_W, CARD_H);
    const east = toCardPoint({ lat: camera.latitude, lng: camera.longitude + 0.0005 }, camera, CARD_W, CARD_H);
    expect(north.y).toBeLessThan(CARD_H / 2);
    expect(north.x).toBeCloseTo(CARD_W / 2, 6);
    expect(east.x).toBeGreaterThan(CARD_W / 2);
    expect(east.y).toBeCloseTo(CARD_H / 2, 6);
  });

  it('spans the world in 512 pt at zoom 0', () => {
    const origin: CardCamera = { latitude: 0, longitude: 0, zoom: 0 };
    expectPoint(toCardPoint({ lat: 0, lng: 90 }, origin, CARD_W, CARD_H), { x: CARD_W / 2 + 128, y: CARD_H / 2 });
  });

  it.each([0, 10, 17])('doubles the distance from the centre when the zoom goes from %i to the next level', (zoom) => {
    const point = { lat: camera.latitude + 0.0003, lng: camera.longitude + 0.0004 };
    const near = toCardPoint(point, { ...camera, zoom }, CARD_W, CARD_H);
    const far = toCardPoint(point, { ...camera, zoom: zoom + 1 }, CARD_W, CARD_H);
    expect(far.x - CARD_W / 2).toBeCloseTo(2 * (near.x - CARD_W / 2), 6);
    expect(far.y - CARD_H / 2).toBeCloseTo(2 * (near.y - CARD_H / 2), 6);
  });
});

describe('fitCamera', () => {
  it('centres the path and keeps every point inside the padded card', () => {
    const camera = fitCamera(JEONGJA, CARD_W, CARD_H, PADDING);
    const points = project(JEONGJA, camera);
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);

    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(CARD_W / 2, 6);
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(CARD_H / 2, 6);
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(PADDING - 0.5);
      expect(p.x).toBeLessThanOrEqual(CARD_W - PADDING + 0.5);
      expect(p.y).toBeGreaterThanOrEqual(PADDING - 0.5);
      expect(p.y).toBeLessThanOrEqual(CARD_H - PADDING + 0.5);
    }
  });

  it('fills the padded card along the axis that binds', () => {
    const ys = project(JEONGJA, fitCamera(JEONGJA, CARD_W, CARD_H, PADDING)).map((p) => p.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(CARD_H - 2 * PADDING, 6);
  });

  it('caps the zoom for a walk of a few metres', () => {
    const cam = fitCamera(JEONGJA.slice(0, 2), CARD_W, CARD_H, PADDING);
    expect(cam.zoom).toBe(MAX_CARD_ZOOM);
  });

  it('zooms out past the cap only for a walk wider than the card', () => {
    const far: LatLng[] = [JEONGJA[0], { lat: 37.3755, lng: 127.1195 }];
    expect(fitCamera(far, CARD_W, CARD_H, PADDING).zoom).toBeLessThan(
      fitCamera(JEONGJA, CARD_W, CARD_H, PADDING).zoom,
    );
  });
});

describe('trimEnd', () => {
  const START: CardPoint = { x: 0, y: 0 };
  const CORNER: CardPoint = { x: 60, y: 0 };
  const END: CardPoint = { x: 60, y: 20 };
  const PATH: CardPoint[] = [START, CORNER, END];
  const NO_POINTS: CardPoint[] = [];

  it('shortens the path by the given distance and keeps its start', () => {
    const trimmed = trimEnd(PATH, 5);
    expect(trimmed[0]).toStrictEqual(START);
    expect(lengthOf(trimmed)).toBeCloseTo(lengthOf(PATH) - 5, 9);
  });

  it('moves the end point back along the last segment', () => {
    const trimmed = trimEnd(PATH, 2);
    expect(trimmed).toHaveLength(PATH.length);
    expectPoint(trimmed[2], { x: 60, y: 18 });
  });

  it.each([
    { cut: 19, vertices: 3, end: { x: 60, y: 1 } },
    { cut: 20, vertices: 2, end: CORNER },
    { cut: 21, vertices: 2, end: { x: 59, y: 0 } },
  ])('crosses a vertex only when the cut reaches the last segment: cut $cut leaves $vertices points', ({ cut, vertices, end }) => {
    const trimmed = trimEnd(PATH, cut);
    expect(trimmed).toHaveLength(vertices);
    expectPoint(trimmed[trimmed.length - 1], end);
  });

  it.each([
    { cut: 39, left: 41 },
    { cut: 40, left: 40 },
    { cut: 41, left: 40 },
    { cut: 10_000, left: 40 },
  ])('never cuts more than half the path: cut $cut of 80 leaves $left', ({ cut, left }) => {
    const trimmed = trimEnd(PATH, cut);
    expect(lengthOf(trimmed)).toBeCloseTo(left, 9);
    expect(trimmed.length).toBeGreaterThanOrEqual(2);
  });

  it.each([-1, 0])('leaves the path alone for a cut of %i', (cut) => {
    expect(trimEnd(PATH, cut)).toStrictEqual(PATH);
  });

  it('returns a copy, not the path it was given', () => {
    expect(trimEnd(PATH, 0)).not.toBe(PATH);
  });

  it.each([
    { points: 0, short: NO_POINTS },
    { points: 1, short: [START] },
  ])('leaves a path of $points points alone', ({ short }) => {
    expect(trimEnd(short, 5)).toStrictEqual(short);
  });
});

describe('cardPoints', () => {
  it('holds the stop, every marker and every walk point', () => {
    const points = cardPoints(STOP, BOARDING);
    expect(points.length).toBe(1 + 1 + JEONGJA.length);
    expect(points[0]).toStrictEqual(STOP);
  });

  it('is the stop alone on a pin-only card, which the camera centres at the cap', () => {
    const cam = fitCamera(cardPoints(STOP, PIN_ONLY), CARD_W, CARD_H, PADDING);
    expect(cam.zoom).toBe(MAX_CARD_ZOOM);
    expect(cam.latitude).toBeCloseTo(STOP.lat, 9);
    expect(cam.longitude).toBeCloseTo(STOP.lng, 9);
  });
});

describe('arrowGapPt', () => {
  it('stops short of the pin, of an exit circle, and of nothing', () => {
    expect(arrowGapPt('stop', BOARDING)).toBe(ARROW_GAP_PT.stop);
    expect(arrowGapPt('exit3', DROP_OFF)).toBe(ARROW_GAP_PT.marker);
    expect(arrowGapPt('exit3', PIN_ONLY)).toBe(0);
  });

  it('stops an arrow outside the exit circle it points at', () => {
    expect(ARROW_GAP_PT.marker).toBeGreaterThan(EXIT_DIAMETER_PT / 2);
  });
});

describe('layoutCard', () => {
  it('draws a boarding walk from the exit to an arrowhead that stops short of the pin', () => {
    const { camera, layout } = layoutOf(BOARDING);
    const [walk] = layout.walks;
    const projected = project(JEONGJA, camera);
    const [apex, left, right] = walk.head;
    const base = midpoint(left, right);

    expect(layout.walks).toHaveLength(1);
    expectPoint(layout.pin, projected[5]);
    expect(distance(apex, layout.pin)).toBeCloseTo(ARROW_GAP_PT.stop, 6);
    expectPoint(unit(base, apex), unit(projected[4], projected[5]));
    expect(distance(apex, base)).toBeCloseTo(ARROW_HEAD_PT.length, 6);
    expect(distance(left, right)).toBeCloseTo(2 * ARROW_HEAD_PT.halfWidth, 6);
    expect((left.x - right.x) * (apex.x - base.x) + (left.y - right.y) * (apex.y - base.y)).toBeCloseTo(0, 6);
  });

  it('ends the shaft where the arrowhead begins, shorter than the walk by the gap and the head', () => {
    const { camera, layout } = layoutOf(BOARDING);
    const { shaft, head } = layout.walks[0];
    const projected = project(JEONGJA, camera);

    expectPoint(shaft[0], projected[0]);
    expectPoint(shaft[shaft.length - 1], midpoint(head[1], head[2]));
    expect(lengthOf(shaft)).toBeCloseTo(lengthOf(projected) - ARROW_GAP_PT.stop - ARROW_HEAD_PT.length, 6);
  });

  it('puts the numbered exit circle at its place on the card', () => {
    const { camera, layout } = layoutOf(BOARDING);
    expect(layout.exits).toHaveLength(1);
    expect(layout.exits[0].id).toBe('exit3');
    expect(layout.exits[0].number).toBe(3);
    expectPoint(layout.exits[0].at, project(JEONGJA, camera)[0]);
  });

  it('draws a drop-off walk from the pin to an arrowhead that stops short of the exit circle', () => {
    const { layout } = layoutOf(DROP_OFF);
    const { shaft, head } = layout.walks[0];

    expectPoint(shaft[0], layout.pin);
    expect(distance(head[0], layout.exits[0].at)).toBeCloseTo(ARROW_GAP_PT.marker, 6);
  });

  it('draws a walk whose end marker was dropped all the way to its last point', () => {
    const dropped = cardMap({ paths: DROP_OFF.paths });
    const { camera, layout } = layoutOf(dropped);

    expect(layout.exits).toEqual([]);
    expectPoint(layout.walks[0].head[0], project(JEONGJA, camera)[0]);
  });

  it('puts the pin at the middle of a pin-only card, with nothing else', () => {
    const { layout } = layoutOf(PIN_ONLY);

    expectPoint(layout.pin, { x: CARD_W / 2, y: CARD_H / 2 });
    expect(layout.exits).toEqual([]);
    expect(layout.walks).toEqual([]);
  });

  it('keeps an exit with no walk as a mark inside the card', () => {
    const { layout } = layoutOf(cardMap({ markers: [exitMarker()] }));

    expect(layout.walks).toEqual([]);
    expect(layout.exits).toHaveLength(1);
    expect(layout.exits[0].at.x).toBeGreaterThan(0);
    expect(layout.exits[0].at.x).toBeLessThan(CARD_W);
    expect(layout.exits[0].at.y).toBeGreaterThan(0);
    expect(layout.exits[0].at.y).toBeLessThan(CARD_H);
  });

  it('keeps the arrow of a walk shorter than its gap pointing at the target', () => {
    const near: LatLng = { lat: STOP.lat + 0.00001, lng: STOP.lng };
    const { layout } = layoutOf(
      cardMap({ markers: [exitMarker({ coords: near })], paths: [{ from: 'exit3', to: 'stop', points: [near, STOP] }] }),
    );
    const { shaft, head } = layout.walks[0];
    const exitAt = layout.exits[0].at;

    expect(distance(exitAt, layout.pin)).toBeLessThan(2 * ARROW_GAP_PT.stop);
    expect(shaft.length).toBeGreaterThanOrEqual(2);
    expect(distance(head[0], exitAt)).toBeCloseTo(distance(exitAt, layout.pin) / 2, 6);
    expectPoint(unit(exitAt, head[0]), unit(exitAt, layout.pin));
  });

  it('points the arrowhead along the last segment that has a length', () => {
    const [from, to] = [JEONGJA[0], JEONGJA[1]];
    const { camera, layout } = layoutOf(cardMap({ paths: [{ from: 'stop', to: 'ghost', points: [from, to, to] }] }));
    const [apex, left, right] = layout.walks[0].head;
    const [fromAt, toAt] = project([from, to], camera);

    expectPoint(apex, toAt);
    expectPoint(unit(midpoint(left, right), apex), unit(fromAt, toAt));
  });

  it('draws a walk with no length as a head that has no area', () => {
    const { layout } = layoutOf(cardMap({ paths: [{ from: 'stop', to: 'ghost', points: [STOP, STOP] }] }));
    const { head } = layout.walks[0];

    for (const p of head) {
      expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
      expectPoint(p, head[0]);
    }
  });
});

describe('describeMap', () => {
  it('names each walk from where it starts to where it ends', () => {
    expect(describeMap('Jeongja Stn. Exit 3', BOARDING)).toBe('Exit 3 → Jeongja Stn. Exit 3');
    expect(describeMap('Jeongja Stn. Exit 2', DROP_OFF)).toBe('Jeongja Stn. Exit 2 → Exit 3');
  });

  it('names the stop and its markers when there is no walk', () => {
    expect(describeMap('Jeongja Stn. Exit 2', cardMap({ markers: [exitMarker()] }))).toBe('Jeongja Stn. Exit 2, Exit 3');
    expect(describeMap('Gangnam median', PIN_ONLY)).toBe('Gangnam median');
  });

  it('falls back to the stop when the marker at a walk end was dropped', () => {
    expect(describeMap('Jeongja Stn. Exit 3', { ...BOARDING, markers: [] })).toBe('Jeongja Stn. Exit 3');
  });
});
