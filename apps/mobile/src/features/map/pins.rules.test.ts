import { describe, it, expect } from 'vitest';
import { parseOrThrow, type ApiEnvelope } from '@skkuverse/shared';
import eventListsLive from './__fixtures__/map-overlays-event-lists-live.json';
import eventLive from './__fixtures__/map-overlays-event-live.json';
import eventSynthetic from './__fixtures__/server-map-overlays.event-synthetic.json';
import { mapOverlaysSchema } from './overlay.schema';
import type { MarkerOverlay } from './overlay.types';
import { festivalLayerIdsOf, visibleFestivalLayerKey } from './layers.rules';
import type { MapLayerDef } from './map-config.types';
import { drawnFestivalPins, resolvePinCollisions, type PinCandidate } from './pins.rules';
import { DEFAULT_TABS } from './map.constants';

const NOON = Date.parse('2026-09-16T12:00:00.000Z');
const DUSK = Date.parse('2026-09-16T19:00:00.000Z');
const DAWN = Date.parse('2026-09-16T04:00:00.000Z');

const SPOT = { lat: 37.295473, lng: 126.971096 };
const ELSEWHERE = { lat: 37.294118, lng: 126.972004 };

const place = (over: Partial<PinCandidate> & { id: string }): PinCandidate => ({
  ...SPOT,
  hours: [],
  order: 0,
  pinPriority: 0,
  ...over,
});

const DAY = { startAt: '2026-09-16T11:00:00.000Z', endAt: '2026-09-16T15:00:00.000Z', label: null };
const NIGHT = { startAt: '2026-09-16T18:00:00.000Z', endAt: '2026-09-17T00:00:00.000Z', label: null };

const ids = (out: PinCandidate[]) => out.map((m) => m.id);

describe('resolvePinCollisions — step 1, openness outranks everything', () => {
  const booth = place({ id: 'daybooth-01', hours: [DAY], pinPriority: 10 });
  const bar = place({ id: 'bar-01', hours: [NIGHT], pinPriority: 30 });

  it('draws the day booth at noon even though the bar outranks it', () => {
    expect(ids(resolvePinCollisions([booth, bar], NOON))).toEqual(['daybooth-01']);
  });

  it('draws the bar at dusk', () => {
    expect(ids(resolvePinCollisions([booth, bar], DUSK))).toEqual(['bar-01']);
  });

  it('does not depend on input order', () => {
    expect(ids(resolvePinCollisions([bar, booth], NOON))).toEqual(['daybooth-01']);
  });
});

describe('resolvePinCollisions — step 2, pinPriority between two open places', () => {
  it('draws the stage over the 화장실', () => {
    const stage = place({ id: 'stage', hours: [DAY], pinPriority: 50 });
    const toilet = place({ id: 'toilet', hours: [], pinPriority: 5 });
    expect(ids(resolvePinCollisions([toilet, stage], NOON))).toEqual(['stage']);
  });

  it('treats an always-open place as open, so it can win on priority', () => {
    const toilet = place({ id: 'toilet', hours: [], pinPriority: 5 });
    const shutBar = place({ id: 'bar', hours: [NIGHT], pinPriority: 30 });
    expect(ids(resolvePinCollisions([shutBar, toilet], NOON))).toEqual(['toilet']);
  });
});

describe('resolvePinCollisions — step 3, next opening soonest', () => {
  it('does NOT jump over pinPriority for a closed pair', () => {
    const booth = place({ id: 'booth', hours: [DAY], pinPriority: 10 });
    const bar = place({ id: 'bar', hours: [NIGHT], pinPriority: 30 });
    expect(ids(resolvePinCollisions([bar, booth], DAWN))).toEqual(['bar']);
  });

  it('points the overnight map at whichever equal-rank stall opens first', () => {
    const tonight = place({ id: 'bar-a', hours: [NIGHT], pinPriority: 30 });
    const tomorrow = place({
      id: 'bar-b',
      hours: [{ startAt: '2026-09-17T18:00:00.000Z', endAt: '2026-09-18T00:00:00.000Z', label: null }],
      pinPriority: 30,
    });
    expect(ids(resolvePinCollisions([tomorrow, tonight], DAWN))).toEqual(['bar-a']);
  });

  it('a place that never opens again loses to one that still will', () => {
    const finished = place({ id: 'finished', hours: [DAY] });
    const upcoming = place({
      id: 'upcoming',
      hours: [{ startAt: '2026-09-19T11:00:00.000Z', endAt: '2026-09-19T15:00:00.000Z', label: null }],
    });
    const afterEverything = Date.parse('2026-09-18T00:00:00.000Z');
    expect(ids(resolvePinCollisions([finished, upcoming], afterEverything))).toEqual(['upcoming']);
  });
});

describe('resolvePinCollisions — step 4, a total order', () => {
  it('falls through to order, then id', () => {
    const a = place({ id: 'a', order: 20 });
    const b = place({ id: 'b', order: 10 });
    expect(ids(resolvePinCollisions([a, b], NOON))).toEqual(['b']);

    const x = place({ id: 'x' });
    const y = place({ id: 'y' });
    expect(ids(resolvePinCollisions([y, x], NOON))).toEqual(['x']);
  });
});

describe('resolvePinCollisions — what it leaves alone', () => {
  it('keeps every place that has its coordinate to itself', () => {
    const here = place({ id: 'here' });
    const there = place({ id: 'there', ...ELSEWHERE });
    expect(ids(resolvePinCollisions([here, there], NOON))).toEqual(['here', 'there']);
  });

  it('preserves input order rather than the ladder order', () => {
    const first = place({ id: 'z-first', ...ELSEWHERE, order: 99 });
    const second = place({ id: 'a-second', order: 1 });
    expect(ids(resolvePinCollisions([first, second], NOON))).toEqual(['z-first', 'a-second']);
  });

  it('does not merge two points a genuine survey apart', () => {
    const a = place({ id: 'a', lat: 37.295473, lng: 126.971096 });
    const b = place({ id: 'b', lat: 37.295485, lng: 126.971096 });
    expect(ids(resolvePinCollisions([a, b], NOON))).toEqual(['a', 'b']);
  });

  it('merges the same point arriving with float noise', () => {
    const a = place({ id: 'a', lat: 37.295473, lng: 126.971096 });
    const b = place({ id: 'b', lat: 37.2954730000001, lng: 126.971096 });
    expect(resolvePinCollisions([a, b], NOON)).toHaveLength(1);
  });

  it('is empty for an empty set', () => {
    expect(resolvePinCollisions([], NOON)).toEqual([]);
  });
});

describe('resolvePinCollisions — step 0, the selected place wins its coordinate', () => {
  const booth = place({ id: 'daybooth-01', hours: [DAY], pinPriority: 10 });
  const bar = place({ id: 'bar-01', hours: [NIGHT], pinPriority: 30 });

  it('draws the selected bar at noon, when openness alone would draw the booth', () => {
    expect(ids(resolvePinCollisions([booth, bar], NOON, 'bar-01'))).toEqual(['bar-01']);
  });

  it('draws the selected booth at dusk, when openness alone would draw the bar', () => {
    expect(ids(resolvePinCollisions([booth, bar], DUSK, 'daybooth-01'))).toEqual([
      'daybooth-01',
    ]);
  });

  it('does not depend on input order', () => {
    expect(ids(resolvePinCollisions([bar, booth], NOON, 'bar-01'))).toEqual(['bar-01']);
  });

  it('changes nothing when the selected id is at a coordinate of its own', () => {
    const far = place({ ...ELSEWHERE, id: 'far', hours: [DAY] });
    expect(ids(resolvePinCollisions([booth, bar, far], NOON, 'far'))).toEqual([
      'daybooth-01',
      'far',
    ]);
  });

  it('changes nothing when the selected id matches no marker', () => {
    expect(ids(resolvePinCollisions([booth, bar], NOON, 'not-here'))).toEqual([
      'daybooth-01',
    ]);
  });

  it('changes nothing when the argument is null or absent', () => {
    expect(ids(resolvePinCollisions([booth, bar], NOON, null))).toEqual(['daybooth-01']);
    expect(ids(resolvePinCollisions([booth, bar], NOON))).toEqual(['daybooth-01']);
  });

});

describe('an event marker as a PinCandidate', () => {
  const served = [eventLive, eventListsLive, eventSynthetic].map((fixture) =>
    parseOrThrow(mapOverlaysSchema, (fixture as unknown as ApiEnvelope<unknown>).data, 'map.overlays'),
  );

  it.each(served.map((overlays, index) => ({ index, overlays })))(
    'is named by the placeId its tap carries (fixture $index), the id a selection arrives as',
    ({ overlays }) => {
      const events = overlays.filter((o) => o.kind === 'marker' && o.tap?.kind === 'event');
      expect(events.length).toBeGreaterThan(0);
      for (const marker of events) expect(marker.tap).toMatchObject({ placeId: marker.id });
    },
  );

  it('lets a selection reach the marker that shares its coordinate with another', () => {
    const [markers] = served;
    const [pinned] = markers.filter((o): o is MarkerOverlay => o.kind === 'marker' && o.tap?.kind === 'event');
    const twin: MarkerOverlay = { ...pinned, id: `${pinned.id}-twin`, pinPriority: pinned.pinPriority + 1 };

    const drawn = resolvePinCollisions([twin, pinned], NOON, pinned.tap?.kind === 'event' ? pinned.tap.placeId : null);

    expect(drawn).toEqual([pinned]);
  });
});

describe('drawnFestivalPins — a building pin never enters a festival collision', () => {
  const overlays = parseOrThrow(mapOverlaysSchema, (eventLive as unknown as ApiEnvelope<unknown>).data, 'map.overlays');
  const [booth] = overlays.filter((o): o is MarkerOverlay => o.kind === 'marker' && o.tap?.kind === 'event');
  const festivalLayer: MapLayerDef = {
    id: booth.layerId,
    label: booth.layerId,
    defaultVisibleWhen: { kind: 'always' },
    endpoint: '/map/overlays/event',
    chipGroupId: 'eskara-2026',
    userConfigurable: true,
    tabs: DEFAULT_TABS,
  };
  const buildingLayer: MapLayerDef = { ...festivalLayer, id: 'building_numbers', chipGroupId: null, endpoint: '/map/overlays/campus' };
  const festivalLayers = festivalLayerIdsOf(
    visibleFestivalLayerKey([festivalLayer, buildingLayer], { stackLens: {}, userToggles: { building_numbers: true }, tabDefault: {} }, NOON),
  );
  const building: MarkerOverlay = { ...booth, id: 'b-1', layerId: 'building_numbers', pinPriority: booth.pinPriority + 1, tap: null };
  const rival: MarkerOverlay = { ...booth, id: `${booth.id}-rival`, pinPriority: booth.pinPriority + 1 };

  it('keeps a festival pin that shares its spot with a building pin', () => {
    expect([...drawnFestivalPins([building, booth], festivalLayers, NOON, null)]).toEqual([booth]);
  });

  it('still lets two festival pins on one spot collide', () => {
    expect([...drawnFestivalPins([booth, rival], festivalLayers, NOON, null)]).toEqual([rival]);
  });
});
