import { describe, expect, it } from 'vitest';
import {
  namesArea,
  resolveMarkerGeometry,
} from './marker-shape.rules';
import { DOT_CANVAS_RATIO, DOT_DIAMETER, PIN_HEIGHT, PIN_WIDTH } from './marker.constants';

const LIVE = { width: 22, height: 30, captionTextSize: 9 };

describe('resolveMarkerGeometry — the default is dotThenPin', () => {
  it('draws a dot when nothing is selected and the server said nothing', () => {
    expect(resolveMarkerGeometry(undefined, false, undefined).kind).toBe('dot');
  });

  it('draws a pin for the selected marker', () => {
    expect(resolveMarkerGeometry(undefined, true, undefined).kind).toBe('pin');
  });

  it('treats an explicit dotThenPin the same as an absent shape', () => {
    for (const selected of [true, false]) {
      expect(resolveMarkerGeometry('dotThenPin', selected, LIVE)).toStrictEqual(resolveMarkerGeometry(undefined, selected, LIVE));
    }
  });
});

describe('resolveMarkerGeometry — pin and dot are unconditional', () => {
  it('keeps a pin layer a pin either way', () => {
    expect(resolveMarkerGeometry('pin', false, LIVE).kind).toBe('pin');
    expect(resolveMarkerGeometry('pin', true, LIVE).kind).toBe('pin');
  });

  it('keeps a dot layer a dot either way', () => {
    expect(resolveMarkerGeometry('dot', false, LIVE).kind).toBe('dot');
    expect(resolveMarkerGeometry('dot', true, LIVE).kind).toBe('dot');
  });
});

describe('resolveMarkerGeometry — the anchor follows the shape', () => {
  it('hangs a teardrop by its tip', () => {
    expect(resolveMarkerGeometry('pin', false, LIVE).anchorY).toBe(1);
  });

  it('hangs a disc by its centre', () => {
    expect(resolveMarkerGeometry('dot', false, LIVE).anchorY).toBe(0.5);
  });

  it('moves the anchor with the shape across a selection, not just the image', () => {
    const before = resolveMarkerGeometry('dotThenPin', false, LIVE);
    const after = resolveMarkerGeometry('dotThenPin', true, LIVE);
    expect(before.anchorY).toBe(0.5);
    expect(after.anchorY).toBe(1);
  });
});

describe('resolveMarkerGeometry — geometry comes off the wire, with the old constants as fallbacks', () => {
  it('sizes a pin from style.width/height', () => {
    const g = resolveMarkerGeometry('pin', false, { width: 40, height: 55 });
    expect([g.canvasWidth, g.canvasHeight]).toStrictEqual([40, 55]);
  });

  it('falls a pin back to the constants this file used to hardcode', () => {
    const g = resolveMarkerGeometry('pin', false, undefined);
    expect([g.canvasWidth, g.canvasHeight]).toStrictEqual([PIN_WIDTH, PIN_HEIGHT]);
  });

  it('pads the dot canvas so the tap target is bigger than the visible disc', () => {
    const g = resolveMarkerGeometry('dot', false, { size: 18 });
    expect(g.canvasWidth).toBe(18 * DOT_CANVAS_RATIO);
    expect(g.canvasWidth).toBe(g.canvasHeight);
    expect(g.canvasWidth > 18, 'the canvas must exceed the visible disc').toBeTruthy();
  });

  it('falls the dot back to DOT_DIAMETER when the server sends no size', () => {
    const g = resolveMarkerGeometry('dot', false, LIVE);
    expect(g.canvasWidth).toBe(DOT_DIAMETER * DOT_CANVAS_RATIO);
  });

  it('grows a selected dot to the pin width, so one wire field sizes both shapes', () => {
    const g = resolveMarkerGeometry('dot', true, LIVE);
    expect(g.canvasWidth).toBe(LIVE.width * DOT_CANVAS_RATIO);
  });
});

describe('resolveMarkerGeometry — a selected marker is visibly bigger than an unselected one', () => {
  it('holds for dotThenPin', () => {
    const dot = resolveMarkerGeometry('dotThenPin', false, LIVE);
    const pin = resolveMarkerGeometry('dotThenPin', true, LIVE);
    expect(dot.canvasWidth / DOT_CANVAS_RATIO < pin.canvasWidth).toBeTruthy();
  });

  it('holds for dot', () => {
    expect(resolveMarkerGeometry('dot', false, LIVE).canvasWidth <
        resolveMarkerGeometry('dot', true, LIVE).canvasWidth).toBeTruthy();
  });
});

describe('namesArea', () => {
  it('is true for a chip marker, which labels a whole area', () => {
    expect(namesArea({ kind: 'chip', chipId: 'view_food' })).toBe(true);
  });

  it.each([
    ['an event place', { kind: 'event', placeId: 'booth-1' }],
    ['a building', { kind: 'skku_building', placeId: '1' }],
    ['a bus stop', { kind: 'bus_stop', placeId: 'stop-1' }],
    ['no tap at all', null],
  ] as const)('is false for %s', (_name, tap) => {
    expect(namesArea(tap)).toBe(false);
  });
});
