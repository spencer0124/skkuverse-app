import { describe, expect, it } from 'vitest';
import {
  boundsForPadding,
  cameraSnapshotOf,
  distinctCommand,
  frameOf,
  logoMarginOf,
  metresPerPointAt,
  moveCamera,
  sdkMapPadding,
  visibleMapPadding,
  zoomToFit,
} from './camera-move.rules';
import type { MapChipCamera } from './map-config.types';
import type { LatLng } from '@skkuverse/shared';
import { MID_PERCENT, NAVER_LOGO_MARGIN } from './sheet-detents.constants';
import { POINT_SPAN_DEG, MIN_VISIBLE_BAND } from './camera.constants';

const FLAT: MapChipCamera = {
  lat: 37.295129,
  lng: 126.971234,
  zoom: 17.5,
  tilt: 0,
  bearing: 0,
  durationMs: 500,
};

const spy = () => {
  const calls: unknown[] = [];
  return { calls, fn: (arg: unknown) => calls.push(arg) };
};

const run = (target: MapChipCamera, current: { tilt?: number; bearing?: number } | null) => {
  const animate = spy();
  const command = spy();
  moveCamera(target, { current, animate: animate.fn, command: command.fn });
  return { animate, command };
};

describe('moveCamera — the imperative path, when no attitude has to change', () => {
  it('animates a flat target at an already flat map, so it keeps its duration', () => {
    const { animate, command } = run(FLAT, { tilt: 0, bearing: 0 });
    expect(command.calls.length).toBe(0);
    expect(animate.calls[0]).toStrictEqual({
      latitude: 37.295129,
      longitude: 126.971234,
      zoom: 17.5,
      duration: 500,
    });
  });

  it('animates a TILTED target at a map already at that tilt', () => {
    const { animate, command } = run({ ...FLAT, tilt: 45 }, { tilt: 45, bearing: 0 });
    expect(command.calls.length).toBe(0);
    expect(animate.calls.length).toBe(1);
  });

  it('reads a missing attitude member as 0 rather than as unknown', () => {
    const { animate } = run(FLAT, {});
    expect(animate.calls.length).toBe(1);
  });
});

describe('moveCamera — the prop path, when the attitude has to change', () => {
  it('un-rotates a rotated map for a bearing-0 target', () => {
    const { animate, command } = run(FLAT, { tilt: 0, bearing: 45 });
    expect(animate.calls.length).toBe(0);
    expect(command.calls[0]).toStrictEqual({
      latitude: 37.295129,
      longitude: 126.971234,
      zoom: 17.5,
      tilt: 0,
      bearing: 0,
    });
  });

  it('un-tilts a tilted map for a tilt-0 target', () => {
    const { animate, command } = run(FLAT, { tilt: 40, bearing: 0 });
    expect(animate.calls.length).toBe(0);
    expect((command.calls[0] as { tilt: number }).tilt).toBe(0);
  });

  it('applies a tilt the map does not have', () => {
    const { animate, command } = run({ ...FLAT, tilt: 45 }, { tilt: 0, bearing: 0 });
    expect(animate.calls.length).toBe(0);
    expect((command.calls[0] as { tilt: number }).tilt).toBe(45);
  });

  it('commands a map that has not reported a camera, since its attitude is unknown', () => {
    const { animate, command } = run(FLAT, null);
    expect(animate.calls.length).toBe(0);
    expect((command.calls[0] as { bearing: number }).bearing).toBe(0);
  });

  it('applies a bearing the map does not have', () => {
    const { animate, command } = run({ ...FLAT, bearing: 90 }, { tilt: 0, bearing: 0 });
    expect(animate.calls.length).toBe(0);
    expect((command.calls[0] as { bearing: number }).bearing).toBe(90);
  });
});

describe('distinctCommand — a repeated camera order is still delivered', () => {
  const ORDER = { latitude: 37.295129, longitude: 126.971234, zoom: 17.5, tilt: 0, bearing: 6 };

  it('passes the first order through', () => {
    expect(distinctCommand(undefined, ORDER)).toBe(ORDER);
  });

  it('passes a different order through unchanged', () => {
    const prev = { ...ORDER, bearing: 0 };
    expect(distinctCommand(prev, ORDER)).toBe(ORDER);
  });

  it('nudges an order that repeats the previous one, invisibly', () => {
    const next = distinctCommand({ ...ORDER }, ORDER);
    expect(next.latitude).not.toBe(ORDER.latitude);
    expect(Math.abs(next.latitude - ORDER.latitude) < 1e-8).toBeTruthy();
    expect({ ...next, latitude: ORDER.latitude }).toStrictEqual(ORDER);
  });

  it('never repeats the previous write across a run of identical taps', () => {
    let prev: typeof ORDER | undefined;
    for (let i = 0; i < 5; i++) {
      const next = distinctCommand(prev, ORDER);
      if (prev) expect(next).not.toStrictEqual(prev);
      prev = next;
    }
  });

  it('keeps the fields it does not compare', () => {
    const withExtra = { ...ORDER, reason: 'Developer' };
    expect(distinctCommand(ORDER, withExtra).reason).toBe('Developer');
  });
});

describe('moveCamera — attitude is compared within a tolerance', () => {
  const ROTATED: MapChipCamera = { ...FLAT, bearing: 6 };

  it('animates when the reported heading is 6 plus float noise', () => {
    const { animate, command } = run(ROTATED, { tilt: 0, bearing: 6.000000000000001 });
    expect(command.calls.length).toBe(0);
    expect(animate.calls.length).toBe(1);
  });

  it('still commands a real change of heading', () => {
    const { animate, command } = run(ROTATED, { tilt: 0, bearing: 7 });
    expect(animate.calls.length).toBe(0);
    expect(command.calls.length).toBe(1);
  });

  it('treats headings either side of north as close', () => {
    const { animate, command } = run(FLAT, { tilt: 0, bearing: 359.999 });
    expect(command.calls.length).toBe(0);
    expect(animate.calls.length).toBe(1);
  });
});

describe('a remembered camera and its restore', () => {
  it('records what the map reported, with a flat attitude where it reported none', () => {
    const snapshot = cameraSnapshotOf({ latitude: 37.58, longitude: 126.99, zoom: 16 });

    expect(snapshot).toEqual({ latitude: 37.58, longitude: 126.99, zoom: 16, tilt: 0, bearing: 0 });
  });

  it('records nothing for a settle that reported no zoom', () => {
    const snapshot = cameraSnapshotOf({ latitude: 37.58, longitude: 126.99 });

    expect(snapshot).toBeNull();
  });
});

describe('frameOf: the frame that shows every point', () => {
  const HYEHWA: LatLng = { lat: 37.5834729904, lng: 127.0017632862 };
  const STADIUM: LatLng = { lat: 37.5906, lng: 126.9922 };

  it('is null without a point', () => {
    expect(frameOf([])).toBeNull();
    expect(frameOf([null, null])).toBeNull();
  });

  it('is the bounds of a route, south-west to north-east, with a stop without coordinates ignored', () => {
    const frame = frameOf([HYEHWA, null, STADIUM]);

    expect(frame).toStrictEqual({
      kind: 'bounds',
      sw: { lat: HYEHWA.lat, lng: STADIUM.lng },
      ne: { lat: STADIUM.lat, lng: HYEHWA.lng },
    });
    expect(frame).toStrictEqual(frameOf([HYEHWA, STADIUM]));
  });

  it('is the one point for a lone stop, which fit-bounds would zoom onto the pavement', () => {
    expect(frameOf([HYEHWA])).toStrictEqual({ kind: 'point', lat: HYEHWA.lat, lng: HYEHWA.lng });
  });

  it('is the centre point of a cluster no wider than the point span, and bounds once it is wider', () => {
    const near = { lat: HYEHWA.lat + POINT_SPAN_DEG * 0.9, lng: HYEHWA.lng + POINT_SPAN_DEG * 0.9 };
    const wide = { lat: HYEHWA.lat + POINT_SPAN_DEG * 1.01, lng: HYEHWA.lng };

    expect(frameOf([HYEHWA, near])).toStrictEqual({
      kind: 'point',
      lat: (HYEHWA.lat + near.lat) / 2,
      lng: (HYEHWA.lng + near.lng) / 2,
    });
    expect(frameOf([HYEHWA, wide])).toMatchObject({ kind: 'bounds' });
  });
});

describe('visibleMapPadding: the content padding that makes the camera the visible map', () => {
  const TALL = { containerHeight: 1000, minBand: 120 };
  const ALL_32 = { top: 32, bottom: 32, side: 32 };

  it('pads the top and the bottom by the detent’s own margins, the sides by the frame margin', () => {
    const tight = visibleMapPadding({ controlsBottom: 122, sheetRest: 480.7, tabBarInset: 83, margins: { top: 12, bottom: 12, side: 32 }, containerHeight: 874, minBand: 120 });
    expect(tight).toStrictEqual({ top: 134, bottom: 492.7, left: 32, right: 32 });
    const low = visibleMapPadding({ controlsBottom: 122, sheetRest: 262.2, tabBarInset: 83, margins: { top: 48, bottom: 24, side: 32 }, containerHeight: 874, minBand: 120 });
    expect(low).toStrictEqual({ top: 170, bottom: 286.2, left: 32, right: 32 });
  });
  it('clears the top controls above, the resting sheet below, and keeps the frame margin on every side', () => {
    const padding = visibleMapPadding({ controlsBottom: 160, sheetRest: 560, tabBarInset: 83, margins: ALL_32, ...TALL });

    expect(padding).toStrictEqual({ top: 192, bottom: 592, left: 32, right: 32 });
  });

  it('clears the tab bar below when the sheet rests under it, as a sheet that covers the whole map does', () => {
    expect(visibleMapPadding({ controlsBottom: 160, sheetRest: 0, tabBarInset: 83, margins: ALL_32, ...TALL }).bottom).toBe(115);
    expect(visibleMapPadding({ controlsBottom: 0, sheetRest: 0, tabBarInset: 0, margins: ALL_32, ...TALL })).toStrictEqual({
      top: 32,
      bottom: 32,
      left: 32,
      right: 32,
    });
  });

  it('keeps the sheet while the band it leaves is at least the floor', () => {
    const input = { controlsBottom: 100, sheetRest: 400, tabBarInset: 83, margins: ALL_32, minBand: 120 };

    expect(visibleMapPadding({ ...input, containerHeight: 684 }).bottom).toBe(432);
  });

  it('drops the sheet and pads by the tab bar alone when the band would be under the floor, so the camera centres in the map the sheet would reveal', () => {
    const input = { controlsBottom: 100, sheetRest: 400, tabBarInset: 83, margins: ALL_32, minBand: 120 };

    expect(visibleMapPadding({ ...input, containerHeight: 683 }).bottom).toBe(115);
    expect(
      visibleMapPadding({ controlsBottom: 161, sheetRest: 612, tabBarInset: 83, margins: ALL_32, containerHeight: 874, minBand: 120 }),
    ).toStrictEqual({ top: 193, bottom: 115, left: 32, right: 32 });
    expect(
      visibleMapPadding({ controlsBottom: 161, sheetRest: 713, tabBarInset: 83, margins: ALL_32, containerHeight: 874, minBand: 120 }).bottom,
    ).toBe(115);
  });
});

describe('the line sheet at its opening height against the visible-band floor', () => {
  const route = (windowHeight: number, controlsBottom: number) =>
    visibleMapPadding({
      controlsBottom,
      sheetRest: (windowHeight * MID_PERCENT) / 100,
      tabBarInset: 83,
      margins: { top: 32, bottom: 32, side: 32 },
      containerHeight: windowHeight,
      minBand: MIN_VISIBLE_BAND,
    });

  it('keeps the sheet in the padding on an iPhone 17 Pro, with a band of about 168 pt', () => {
    const padding = route(874, 161);

    expect(874 - padding.top - padding.bottom).toBeGreaterThanOrEqual(MIN_VISIBLE_BAND);
    expect(padding.bottom).toBeCloseTo(0.55 * 874 + 32, 5);
  });

  it('drops the sheet on a 667 pt iPhone, where the band is about 114 pt, just under the floor', () => {
    const padding = route(667, 122);

    expect(padding.bottom).toBe(83 + 32);
  });
});

describe('the Naver zoom scale at the campuses’ latitude', () => {
  it('is one level deeper than Web Mercator with 256 pt tiles: zoom 14 is 3.79 m per point, measured on the simulator', () => {
    expect(metresPerPointAt(14)).toBeCloseTo(3.79, 2);
    expect(metresPerPointAt(13)).toBeCloseTo(2 * metresPerPointAt(14), 6);
  });

  it('gives the zoom at which a span fills a band, the tighter axis deciding', () => {
    expect(zoomToFit({ northSouth: 2131, eastWest: 690 }, { width: 338, height: 247 })).toBeCloseTo(12.81, 2);
    expect(zoomToFit({ northSouth: 100, eastWest: 100 }, { width: 50, height: 500 })).toBeCloseTo(zoomToFit({ northSouth: 100, eastWest: 100 }, { width: 50, height: 50 }), 6);
  });
});

describe('sdkMapPadding: the band handed to the SDK with the logo pulled into the top-left corner', () => {
  const BAND = { top: 134, bottom: 492.7, left: 32, right: 32 };
  const centreOf = (p: { top: number; bottom: number; left: number; right: number }, size: { width: number; height: number }) => ({
    x: (p.left + size.width - p.right) / 2,
    y: (p.top + size.height - p.bottom) / 2,
  });

  it('drops the side padding and lifts the top to where the logo should sit, under the controls', () => {
    const padding = sdkMapPadding(BAND, { logoTop: 60 });

    expect(padding.left).toBe(0);
    expect(padding.right).toBe(0);
    expect(padding.top).toBe(60);
  });

  it('keeps the centre of the band, so a move, a follow and a settle read the same point as before', () => {
    const size = { width: 402, height: 874 };

    const padding = sdkMapPadding(BAND, { logoTop: 60 });

    expect(centreOf(padding, size)).toStrictEqual(centreOf(BAND, size));
  });

  it('lifts the top only as far as the bottom can give, so the centre never moves and no side goes negative', () => {
    const band = { top: 192, bottom: 115, left: 32, right: 32 };

    const padding = sdkMapPadding(band, { logoTop: 10 });

    expect(padding).toStrictEqual({ top: 77, bottom: 0, left: 0, right: 0 });
  });

  it('never pushes the top down, and reads a corner above the map as its edge', () => {
    expect(sdkMapPadding(BAND, { logoTop: 200 }).top).toBe(134);
    const aboveTheMap = sdkMapPadding(BAND, { logoTop: -62 });
    expect(aboveTheMap.top).toBe(0);
    expect(aboveTheMap.bottom).toBeCloseTo(358.7, 9);
  });
});

describe('logoMarginOf: the NAVER logo hangs under the controls without a padding too', () => {
  it('hangs the logo where a padded map hangs it, the padding top plus the SDK’s floored margin', () => {
    const padded = sdkMapPadding({ top: 134, bottom: 492.7, left: 32, right: 32 }, { logoTop: 60 });

    const margin = logoMarginOf(undefined, { logoTop: 60 });

    expect(margin?.top).toBe(padded.top + NAVER_LOGO_MARGIN);
  });

  it('leaves the margin to the padding where there is one, which already places the logo', () => {
    expect(logoMarginOf({ top: 60, bottom: 400, left: 0, right: 0 }, { logoTop: 60 })).toBeUndefined();
  });

  it('reads a corner above the map as its edge', () => {
    expect(logoMarginOf(undefined, { logoTop: -20 })?.top).toBe(NAVER_LOGO_MARGIN);
  });
});

describe('boundsForPadding: a frame fitted into the SDK padding lands where it landed in the band', () => {
  const BAND = { top: 134, bottom: 492.7, left: 32, right: 32 };
  const SIZE = { width: 402, height: 874 };
  const ROUTE = { sw: { lat: 37.578, lng: 126.994 }, ne: { lat: 37.590, lng: 127.004 } };
  const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const contentOf = (p: typeof BAND) => ({ width: SIZE.width - p.left - p.right, height: SIZE.height - p.top - p.bottom });
  const fitZoomOf = (b: typeof ROUTE, content: { width: number; height: number }) => ({
    x: Math.log2(content.width / (b.ne.lng - b.sw.lng)),
    y: Math.log2(content.height / (mercatorY(b.ne.lat) - mercatorY(b.sw.lat))),
  });

  it('fits at the zoom the band gave, on each axis', () => {
    const padding = sdkMapPadding(BAND, { logoTop: 60 });

    const bounds = boundsForPadding(ROUTE, { band: BAND, padding, size: SIZE });

    const before = fitZoomOf(ROUTE, contentOf(BAND));
    const after = fitZoomOf(bounds, contentOf(padding));
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });

  it('keeps the frame’s centre, so the route sits where the band centred it', () => {
    const padding = sdkMapPadding(BAND, { logoTop: 60 });

    const bounds = boundsForPadding(ROUTE, { band: BAND, padding, size: SIZE });

    expect((bounds.sw.lng + bounds.ne.lng) / 2).toBeCloseTo((ROUTE.sw.lng + ROUTE.ne.lng) / 2, 12);
    expect((mercatorY(bounds.sw.lat) + mercatorY(bounds.ne.lat)) / 2).toBeCloseTo(
      (mercatorY(ROUTE.sw.lat) + mercatorY(ROUTE.ne.lat)) / 2,
      12,
    );
  });

  it('returns the frame unchanged where the padding is the band', () => {
    expect(boundsForPadding(ROUTE, { band: BAND, padding: BAND, size: SIZE })).toStrictEqual(ROUTE);
  });
});
