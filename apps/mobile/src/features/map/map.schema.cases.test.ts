import { describe, it, expect } from 'vitest';
import {
  parseOrThrow,
  type ApiEnvelope,
} from '@skkuverse/shared';
import { mapConfigSchema } from './map-config.schema';
import { mapOverlaysSchema } from './overlay.schema';
import { DEFAULT_CAMERA_DEFAULTS, DEFAULT_MAP_CONFIG, DEFAULT_NAVER_STYLE_ID, DEFAULT_TABS } from './map.constants';

const parseMapConfig = (envelope: ApiEnvelope<unknown>) => parseOrThrow(mapConfigSchema, envelope.data, 'map.config');
const parseOverlayData = (envelope: ApiEnvelope<unknown>) =>
  parseOrThrow(mapOverlaysSchema, envelope.data, 'map.overlays');

const envelope = (data: unknown): ApiEnvelope<unknown> => ({
  meta: { code: 200 },
  data,
});

const layer = (over: Record<string, unknown> = {}) => ({
  id: 'l1',
  label: 'L',
  defaultVisibleWhen: { kind: 'always' },
  endpoint: '/x',
  ...over,
});

const pos = (lng: unknown, lat: unknown) => [lng, lat];

const point = (lng: unknown, lat: unknown) => ({ type: 'Point', coordinates: pos(lng, lat) });

const NSC = { lng: 126.97, lat: 37.29 };

const overlay = (over: Record<string, unknown> = {}) => ({
  kind: 'marker',
  id: '1',
  layerId: 'building_numbers',
  geometry: point(NSC.lng, NSC.lat),
  campus: 'nsc',
  text: { ko: '수선관', en: 'Suseon Hall' },
  subtitle: null,
  hours: [],
  fields: [],
  actions: [],
  order: 0,
  pinPriority: 0,
  tap: { kind: 'skku_building', placeId: '1' },
  ...over,
});

const RING = [pos(0, 0), pos(10, 0), pos(10, 10), pos(0, 10), pos(0, 0)];

const parseLayers = (raw: Record<string, unknown>) =>
  parseMapConfig(envelope({ layers: [layer(raw)] })).layers[0];

const parseOne = (over: Record<string, unknown> = {}) =>
  parseOverlayData(envelope({ overlays: [overlay(over)] }));

describe('parseMapConfig — closed unions are checked not asserted', () => {
  it('passes a known markerStyle through', () => {
    expect(parseLayers({ markerStyle: 'textLabel' }).markerStyle).toBe('textLabel');
  });

  it('drops an unknown markerStyle to undefined so the default branch renders', () => {
    expect(parseLayers({ markerStyle: 'hexagon' }).markerStyle).toBeUndefined();
  });

  it('passes placeDot through — the event layers arrived style-less without it', () => {
    expect(parseLayers({ markerStyle: 'placeDot' }).markerStyle).toBe('placeDot');
  });

  it('rejects a non-string markerStyle instead of coercing it', () => {
    expect(parseLayers({ markerStyle: 7 }).markerStyle).toBeUndefined();
  });

  it('reads an absent userConfigurable as true — never fail closed', () => {
    expect(parseLayers({}).userConfigurable).toBe(true);
    expect(parseLayers({ userConfigurable: false }).userConfigurable).toBe(false);
    expect(parseLayers({ userConfigurable: true }).userConfigurable).toBe(true);
  });

  it('carries no renderer on a layer — an overlay names its own', () => {
    expect(parseLayers({ type: 'polyline' })).not.toHaveProperty('type');
  });
});

describe('parseOverlayData — kind is an open enum', () => {
  it('reads each renderer this build has', () => {
    const out = parseOverlayData(
      envelope({
        overlays: [
          overlay({ id: 'm', kind: 'marker' }),
          overlay({ id: 'z', kind: 'polygon', geometry: { type: 'Polygon', coordinates: [RING] } }),
          overlay({ id: 'r', kind: 'path', geometry: { type: 'LineString', coordinates: [pos(0, 0), pos(1, 1)] } }),
        ],
      }),
    );
    expect(out.map((o) => o.kind)).toEqual(['marker', 'polygon', 'path']);
  });

  it('drops ONE unknown kind and keeps every sibling', () => {
    const out = parseOverlayData(
      envelope({
        overlays: [
          overlay({ id: 'before' }),
          overlay({ id: 'future', kind: 'groundImage' }),
          overlay({ id: 'after' }),
        ],
      }),
    );
    expect(out.map((o) => o.id)).toEqual(['before', 'after']);
  });

  it('drops an absent or non-string kind the same way', () => {
    expect(parseOne({ kind: undefined })).toEqual([]);
    expect(parseOne({ kind: 7 })).toEqual([]);
  });

  it('returns [] for a payload with no overlays key at all', () => {
    expect(parseOverlayData(envelope({}))).toEqual([]);
    expect(parseOverlayData(envelope({ markers: [overlay()] }))).toEqual([]);
  });
});

describe('parseOverlayData — geometry is [lng, lat] and a missing one is not (0, 0)', () => {
  it('keeps a well-formed marker, longitude first', () => {
    const out = parseOne();
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ kind: 'marker', lat: NSC.lat, lng: NSC.lng });
  });

  it('drops a null coordinate — the Number(null) === 0 trap', () => {
    expect(parseOne({ geometry: point(NSC.lng, null) })).toEqual([]);
    expect(parseOne({ geometry: point(null, NSC.lat) })).toEqual([]);
  });

  it('drops a numeric STRING rather than coercing it', () => {
    expect(parseOne({ geometry: point('126.97', '37.29') })).toEqual([]);
  });

  it('drops an out-of-range latitude', () => {
    expect(parseOne({ geometry: point(NSC.lng, 200) })).toEqual([]);
  });

  it('drops a [lat, lng]-swapped Seoul pair, which never throws on its own', () => {
    expect(parseOne({ geometry: point(NSC.lat, NSC.lng) })).toEqual([]);
  });

  it('drops geometry that is absent, malformed, or the wrong type for its kind', () => {
    expect(parseOne({ geometry: undefined })).toEqual([]);
    expect(parseOne({ geometry: { type: 'Point' } })).toEqual([]);
    expect(parseOne({ geometry: { type: 'Point', coordinates: [126.97] } })).toEqual([]);
    expect(parseOne({ geometry: { type: 'Polygon', coordinates: [RING] } })).toEqual([]);
  });

  it('drops only the bad overlay, keeping its neighbours', () => {
    const out = parseOverlayData(
      envelope({
        overlays: [
          overlay({ id: '1' }),
          overlay({ id: '2', geometry: point(NSC.lng, null) }),
          overlay({ id: '3' }),
        ],
      }),
    );
    expect(out.map((o) => o.id)).toEqual(['1', '3']);
  });

  it('drops a marker on an unknown campus rather than putting it on the wrong map', () => {
    expect(parseOne({ campus: 'moon' })).toEqual([]);
  });
});

describe('parseOverlayData — polygon, where a zone gets its rings', () => {
  const zone = (coordinates: unknown) =>
    parseOne({ kind: 'polygon', geometry: { type: 'Polygon', coordinates } });

  it('reads the exterior ring in wire order, converting every position', () => {
    const out = zone([RING]);
    expect(out).toHaveLength(1);
    const o = out[0]!;
    expect(o.kind).toBe('polygon');
    if (o.kind !== 'polygon') return;
    expect(o.rings).toHaveLength(1);
    expect(o.rings[0]?.[1]).toEqual({ lat: 0, lng: 10 });
  });

  it('keeps the repeated position that closes the ring', () => {
    const o = zone([RING])[0]!;
    if (o.kind !== 'polygon') return;
    expect(o.rings[0]).toHaveLength(RING.length);
    expect(o.rings[0]?.[0]).toEqual(o.rings[0]?.[RING.length - 1]);
  });

  it('keeps holes as the rings after the first', () => {
    const hole = [pos(2, 2), pos(4, 2), pos(4, 4), pos(2, 2)];
    const o = zone([RING, hole])[0]!;
    if (o.kind !== 'polygon') return;
    expect(o.rings).toHaveLength(2);
    expect(o.rings[1]).toHaveLength(4);
  });

  it('drops the whole zone when any ring holds a bad position', () => {
    expect(zone([[pos(0, 0), pos(10, 0), pos(10, null), pos(0, 0)]])).toEqual([]);
  });

  it('drops a ring too short to bound an area', () => {
    expect(zone([[pos(0, 0), pos(10, 0), pos(0, 0)]])).toEqual([]);
    expect(zone([])).toEqual([]);
  });

  it('carries no pinPriority — a zone has no collision to resolve', () => {
    expect(zone([RING])[0]).not.toHaveProperty('pinPriority');
  });
});

describe('parseOverlayData — path, where a route gets its line', () => {
  const route = (coordinates: unknown) =>
    parseOne({ kind: 'path', geometry: { type: 'LineString', coordinates } });

  it('reads the line in order, converting every position', () => {
    const o = route([pos(0, 0), pos(1, 2), pos(3, 4)])[0]!;
    expect(o.kind).toBe('path');
    if (o.kind !== 'path') return;
    expect(o.line).toEqual([
      { lat: 0, lng: 0 },
      { lat: 2, lng: 1 },
      { lat: 4, lng: 3 },
    ]);
  });

  it('drops a line of fewer than two positions, which cannot be drawn', () => {
    expect(route([pos(0, 0)])).toEqual([]);
    expect(route([])).toEqual([]);
  });

  it('drops the whole route when any position is bad', () => {
    expect(route([pos(0, 0), pos(null, 1), pos(2, 2)])).toEqual([]);
  });
});

describe('parseOverlayData — an overlay belongs to exactly one layer', () => {
  it('drops an overlay with no layerId rather than drawing it on every layer', () => {
    expect(parseOne({ layerId: undefined })).toEqual([]);
  });

  it('drops an overlay with no id — the React key is layerId plus id', () => {
    expect(parseOne({ id: undefined })).toEqual([]);
  });

  it('keeps the same id on two layers, which is the documented case not a collision', () => {
    const out = parseOverlayData(
      envelope({
        overlays: [
          overlay({ id: '2', layerId: 'building_numbers', text: { ko: '1', en: '1' } }),
          overlay({ id: '2', layerId: 'building_labels', text: { ko: '600주년기념관', en: '600th' } }),
        ],
      }),
    );
    expect(out.map((o) => o.layerId)).toEqual(['building_numbers', 'building_labels']);
  });
});

describe('parseOverlayData — text, the field that replaced displayNo', () => {
  it('carries zh when ops authored one', () => {
    const out = parseOne({ text: { ko: '우끼끼친', en: 'Ukkikki', zh: '乌key' } });
    expect(out[0]?.text).toEqual({ ko: '우끼끼친', en: 'Ukkikki', zh: '乌key' });
  });

  it('falls en back to ko when the English string is empty, not just missing', () => {
    expect(parseOne({ text: { ko: '수선관', en: '' } })[0]?.text.en).toBe('수선관');
  });

  it('drops an overlay with no ko text — it would draw blank but still eat a tap target', () => {
    expect(parseOne({ text: { ko: '', en: 'x' } })).toEqual([]);
  });
});

describe('parseOverlayData — tap and window', () => {
  it('narrows a known tap kind', () => {
    const out = parseOne({ tap: { kind: 'event', placeId: 'nsc-plaza-a3' } });
    expect(out[0]?.tap).toEqual({ kind: 'event', placeId: 'nsc-plaza-a3' });
  });

  it('keeps the overlay but makes it inert on an unknown tap kind', () => {
    const out = parseOne({ tap: { kind: 'eskara26', placeId: 'x' } });
    expect(out).toHaveLength(1);
    expect(out[0]?.tap).toBeNull();
  });

  it('reads a chip tap, which runs a chip instead of opening a place', () => {
    const out = parseOne({ tap: { kind: 'chip', chipId: 'eskara26_view_food' } });
    expect(out[0]?.tap).toEqual({ kind: 'chip', chipId: 'eskara26_view_food' });
  });

  it('makes a chip tap with no chip id inert rather than guessing', () => {
    expect(parseOne({ tap: { kind: 'chip', chipId: '' } })[0]?.tap).toBeNull();
    expect(parseOne({ tap: { kind: 'chip', placeId: 'x' } })[0]?.tap).toBeNull();
  });

  it('reads locationAccuracy, and treats a missing or unknown one as exact', () => {
    const accuracy = (over: Record<string, unknown>) => {
      const m = parseOne(over)[0];
      return m?.kind === 'marker' ? m.locationAccuracy : undefined;
    };
    expect(accuracy({ locationAccuracy: 'area' })).toBe('area');
    expect(accuracy({})).toBe('exact');
    expect(accuracy({ locationAccuracy: 'roughly' })).toBe('exact');
  });

  it('accepts tap: null, which is how a backdrop is drawn', () => {
    expect(parseOne({ tap: null })[0]?.tap).toBeNull();
  });

  it('keeps an absent hours list empty, which means always open and only that', () => {
    expect(parseOne({ hours: undefined })[0]?.hours).toEqual([]);
  });

  it('keeps a fully bounded window, with a null label when none is authored', () => {
    const hours = [{ startAt: '2026-09-16T07:00:00.000Z', endAt: '2026-09-16T11:00:00.000Z' }];
    expect(parseOne({ hours })[0]?.hours).toEqual([{ ...hours[0], label: null }]);
  });

  it('keeps every window of a place open on two days', () => {
    const hours = [
      { startAt: '2026-08-27T09:00:00.000Z', endAt: '2026-08-27T15:00:00.000Z' },
      { startAt: '2026-08-28T09:00:00.000Z', endAt: '2026-08-28T15:00:00.000Z' },
    ];
    expect(parseOne({ hours })[0]?.hours).toHaveLength(2);
  });

  it('keeps an unannounced end as null — the start still gates it', () => {
    const hours = [
      { startAt: '2026-10-02T03:00:00.000Z', endAt: '2026-10-02T05:00:00.000Z', label: { ko: '단체 입장' } },
      { startAt: '2026-10-02T05:00:00.000Z', endAt: null, label: { ko: '개별 입장', en: 'Individual entry' } },
    ];
    expect(parseOne({ hours })[0]?.hours).toEqual([
      {
        startAt: '2026-10-02T03:00:00.000Z',
        endAt: '2026-10-02T05:00:00.000Z',
        label: { ko: '단체 입장', en: '단체 입장' },
      },
      { startAt: '2026-10-02T05:00:00.000Z', endAt: null, label: { ko: '개별 입장', en: 'Individual entry' } },
    ]);
  });

  it('drops a window without a start rather than admitting a second way to say "no limit"', () => {
    const hours = [{ startAt: null, endAt: '2026-09-16T07:00:00.000Z' }];
    expect(parseOne({ hours })).toEqual([]);
  });

  it('drops a present but unparseable end rather than reading it as unannounced', () => {
    expect(parseOne({ hours: [{ startAt: '2026-09-16T07:00:00.000Z', endAt: 'late' }] })).toEqual([]);
  });

  it('drops an unparseable bound rather than carrying NaN into the comparison', () => {
    expect(parseOne({ hours: [{ startAt: 'soon', endAt: 'later' }] })).toEqual([]);
  });

  it('drops a place whose every window is unreadable rather than reading it as always open', () => {
    expect(parseOne({ hours: [{ startAt: 'soon', endAt: 'later' }, { startAt: null, endAt: null }] })).toEqual([]);
  });

  it('drops a place whose hours are not a list rather than reading it as always open', () => {
    expect(parseOne({ hours: '09:00-18:00' })).toEqual([]);
  });

  it('keeps the readable windows of a place when only some are unreadable', () => {
    const open = { startAt: '2026-09-16T07:00:00.000Z', endAt: '2026-09-16T11:00:00.000Z' };
    expect(parseOne({ hours: [open, { startAt: 'soon', endAt: 'later' }] })[0]?.hours).toEqual([{ ...open, label: null }]);
  });

  it('reads a null hours list as absent, which means always open', () => {
    expect(parseOne({ hours: null })[0]?.hours).toEqual([]);
  });

  it('carries hours on a zone too — a 취식존 closes like a booth does', () => {
    const hours = [{ startAt: '2026-08-27T09:00:00.000Z', endAt: '2026-08-27T15:00:00.000Z' }];
    const out = parseOne({
      kind: 'polygon',
      geometry: { type: 'Polygon', coordinates: [RING] },
      hours,
    });
    expect(out[0]?.hours).toEqual([{ ...hours[0], label: null }]);
  });
});

describe('parseOverlayData — the place document the card renders', () => {
  it('reads subtitle, fields and actions', () => {
    const out = parseOne({
      subtitle: { ko: '연합 주점', en: 'Joint bar' },
      fields: [{ label: { ko: '메뉴', en: 'Menu' }, value: { ko: '골뱅이소면', en: 'Noodles' } }],
      actions: [
        {
          id: 'a1',
          label: { ko: '안내', en: 'Info' },
          actionType: 'webview',
          actionValue: 'https://example.com',
          style: 'primary',
        },
      ],
    });
    expect(out[0]?.subtitle?.ko).toBe('연합 주점');
    expect(out[0]?.fields).toHaveLength(1);
    expect(out[0]?.actions[0]?.style).toBe('primary');
  });

  it("leaves a building's booth-shaped half as stated emptiness", () => {
    const out = parseOne();
    expect(out[0]?.subtitle).toBeNull();
    expect(out[0]?.fields).toEqual([]);
    expect(out[0]?.actions).toEqual([]);
  });

  it('keeps a button whose actionType this build cannot route', () => {
    const out = parseOne({
      actions: [{ id: 'a1', label: { ko: 'X' }, actionType: 'teleport', actionValue: 'x' }],
    });
    expect(out[0]?.actions[0]?.actionType).toBe('unknown');
  });

  it('keeps a miniapp button whose value is a mini-app target', () => {
    const out = parseOne({
      actions: [
        {
          id: 'w',
          label: { ko: '팔찌 배부 안내' },
          actionType: 'miniapp',
          actionValue: 'eskara-2026/eskara/wristband',
        },
      ],
    });
    expect(out[0]?.actions[0]).toMatchObject({
      actionType: 'miniapp',
      actionValue: 'eskara-2026/eskara/wristband',
    });
  });

  it('drops a miniapp button whose value is not a target, and serves the place', () => {
    const out = parseOne({
      actions: [
        {
          id: 'w',
          label: { ko: 'X' },
          actionType: 'miniapp',
          actionValue: 'https://eskara.miniapp.skkuverse.com/eskara',
        },
      ],
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.actions).toEqual([]);
  });

  it.each(['/eskara/entry', '//example.com/entry', 'example.com/entry', 'javascript:void(0)'])(
    'drops a webview button whose value %s is not an absolute http(s) URL, and serves the place',
    (actionValue) => {
      const out = parseOne({
        actions: [{ id: 'a1', label: { ko: 'X' }, actionType: 'webview', actionValue }],
      });
      expect(out).toHaveLength(1);
      expect(out[0]?.actions).toEqual([]);
    },
  );

  it('keeps a route button whose value is root-relative', () => {
    const out = parseOne({
      actions: [{ id: 'a1', label: { ko: 'X' }, actionType: 'route', actionValue: '/building-map' }],
    });
    expect(out[0]?.actions).toHaveLength(1);
  });

  it('drops a button with no value, and serves the place without it', () => {
    const out = parseOne({
      actions: [{ id: 'a1', label: { ko: 'X' }, actionType: 'webview', actionValue: '' }],
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.actions).toEqual([]);
  });

  it('defaults order and pinPriority to 0 rather than NaN', () => {
    const out = parseOne({ order: 'first' });
    expect(out[0]?.order).toBe(0);
    const o = out[0]!;
    if (o.kind !== 'marker') return;
    expect(o.pinPriority).toBe(0);
  });
});


describe('parseMapConfig — a number is read strictly, never coerced', () => {
  const campus = (over: Record<string, unknown>) => ({
    id: 'hssc',
    label: 'Seoul',
    centerLat: 37.58,
    centerLng: 126.99,
    ...over,
  });

  it.each([null, '', ' ', false, [], {}, 'far', Number.NaN])('reads %s as absent, so the campus zoom falls back rather than becoming 0', (raw) => {
    const [out] = parseMapConfig(envelope({ campuses: [campus({ defaultZoom: raw })] })).campuses;

    expect(out?.defaultZoom).toBe(DEFAULT_MAP_CONFIG.campuses[0]?.defaultZoom);
  });

  it.each([null, '', false, []])('drops a campus whose centre is %s rather than centring it on 0', (raw) => {
    expect(parseMapConfig(envelope({ campuses: [campus({ centerLat: raw })] })).campuses).toEqual([]);
  });

  it('reads a numeric string as its number', () => {
    const [out] = parseMapConfig(envelope({ campuses: [campus({ defaultZoom: '16.5' })] })).campuses;

    expect(out?.defaultZoom).toBe(16.5);
  });
});

describe('parseMapConfig — chipGroupId, the group a chip may swap a layer within', () => {
  it('keeps a declared group verbatim', () => {
    expect(parseLayers({ chipGroupId: 'eskara-2026' }).chipGroupId).toBe('eskara-2026');
  });

  it('parses an absent group to null, so no chip may change the layer', () => {
    expect(parseLayers({}).chipGroupId).toBeNull();
    expect(parseLayers({ chipGroupId: null }).chipGroupId).toBeNull();
    expect(parseLayers({ chipGroupId: '' }).chipGroupId).toBeNull();
    expect(parseLayers({ chipGroupId: 7 }).chipGroupId).toBeNull();
  });
});

describe('parseMapConfig — defaultVisibleWhen, and which way it fails', () => {
  const whenBesideReadableLayer = (raw: unknown) =>
    parseMapConfig(
      envelope({
        layers: [layer({ id: 'readable' }), layer({ id: 'subject', defaultVisibleWhen: raw })],
      }),
    ).layers[1]?.defaultVisibleWhen;

  const whenOmittedBesideReadableLayer = () => {
    const { defaultVisibleWhen: _omitted, ...rest } = layer({ id: 'subject' });
    return parseMapConfig(envelope({ layers: [layer({ id: 'readable' }), rest] })).layers[1]
      ?.defaultVisibleWhen;
  };

  it('keeps each readable kind, a scheduled window as minutes into the day', () => {
    expect(whenBesideReadableLayer({ kind: 'always' })).toEqual({ kind: 'always' });
    expect(whenBesideReadableLayer({ kind: 'never' })).toEqual({ kind: 'never' });
    expect(whenBesideReadableLayer({ kind: 'scheduled', windows: [{ start: '18:00', end: '00:00' }] })).toEqual({
      kind: 'scheduled',
      windows: [{ startMinutes: 18 * 60, endMinutes: 0 }],
    });
  });

  it('reads an UNKNOWN kind as unreadable — which is off, not on', () => {
    expect(whenBesideReadableLayer({ kind: 'seasonal', from: '2026-08-27' })).toBeNull();
    expect(whenBesideReadableLayer({ kind: 'always ' })).toBeNull();
  });

  it('reads an absent or malformed declaration as unreadable', () => {
    expect(whenBesideReadableLayer(undefined)).toBeNull();
    expect(whenBesideReadableLayer(null)).toBeNull();
    expect(whenBesideReadableLayer('always')).toBeNull();
    expect(whenBesideReadableLayer(7)).toBeNull();
    expect(whenOmittedBesideReadableLayer()).toBeNull();
  });

  it('keeps the windows that parse and drops the ones that do not', () => {
    expect(
      whenBesideReadableLayer({
        kind: 'scheduled',
        windows: [
          { start: '11:00', end: '18:00' },
          { start: '18:00', end: '24:00' },
          { start: '7:00', end: '9:00' },
          { start: '10:00', end: '10:00' },
          'nonsense',
          null,
        ],
      }),
    ).toEqual({ kind: 'scheduled', windows: [{ startMinutes: 11 * 60, endMinutes: 18 * 60 }] });
  });

  it('reads a scheduled layer whose every window failed as unreadable, NOT as always', () => {
    expect(whenBesideReadableLayer({ kind: 'scheduled', windows: [{ start: '25:00', end: '99:99' }] })).toBeNull();
    expect(whenBesideReadableLayer({ kind: 'scheduled', windows: [] })).toBeNull();
    expect(whenBesideReadableLayer({ kind: 'scheduled' })).toBeNull();
    expect(whenBesideReadableLayer({ kind: 'scheduled', windows: 'evening' })).toBeNull();
  });

  it('fails the parse when NO layer is readable', () => {
    expect(() =>
      parseMapConfig(envelope({ layers: [layer({ defaultVisibleWhen: { kind: 'seasonal' } })] })),
    ).toThrow(/no readable layer/);
  });

  it('does not fire the floor while one layer is still readable', () => {
    const out = parseMapConfig(
      envelope({
        layers: [
          layer({ id: 'ok' }),
          layer({ id: 'future', defaultVisibleWhen: { kind: 'seasonal' } }),
        ],
      }),
    );
    expect(out).not.toBe(DEFAULT_MAP_CONFIG);
    expect(out.layers.map((l) => l.id)).toEqual(['ok', 'future']);
    expect(out.layers[1]?.defaultVisibleWhen).toBeNull();
  });
});

describe('parseMapConfig — the marker geometry that used to be hardcoded', () => {
  it('reads every style member the server sends', () => {
    const style = parseLayers({
      style: { color: 'F04452', width: 22, height: 30, size: 16, captionTextSize: 9, zIndex: 100000 },
    }).style;
    expect(style).toEqual({
      color: 'F04452',
      outlineColor: undefined,
      width: 22,
      height: 30,
      size: 16,
      captionTextSize: 9,
      zIndex: 100000,
      shape: undefined,
    });
  });
});

describe('parseMapConfig — style.shape, the marker shape axis', () => {
  it('passes each known shape through', () => {
    for (const shape of ['pin', 'dot', 'dotThenPin'] as const) {
      expect(parseLayers({ style: { shape } }).style?.shape).toBe(shape);
    }
  });

  it('drops an unknown shape to undefined so the client default renders', () => {
    expect(parseLayers({ style: { shape: 'teardrop' } }).style?.shape).toBeUndefined();
  });

  it('drops a non-string shape to undefined', () => {
    expect(parseLayers({ style: { shape: 3 } }).style?.shape).toBeUndefined();
  });

  it('leaves shape undefined for a server that predates the field', () => {
    expect(parseLayers({ style: { color: 'F04452' } }).style?.shape).toBeUndefined();
  });
});

describe('parseMapConfig — a malformed style value falls back rather than becoming NaN', () => {
  it('drops a non-numeric geometry value to undefined', () => {
    const style = parseLayers({
      style: { width: '16px', height: true, size: {}, captionTextSize: [], zIndex: null },
    }).style;
    expect(style).toEqual({
      color: undefined,
      outlineColor: undefined,
      width: undefined,
      height: undefined,
      size: undefined,
      captionTextSize: undefined,
      zIndex: undefined,
      shape: undefined,
    });
  });

  it('still accepts a number that arrived as a numeric string', () => {
    expect(parseLayers({ style: { size: '16' } }).style?.size).toBe(16);
  });
});

describe('parseMapConfig — cameraDefaults', () => {
  const parseDefaults = (raw: unknown) =>
    parseMapConfig(envelope({ cameraDefaults: raw })).cameraDefaults;

  it('reads what the server sends', () => {
    expect(
      parseDefaults({
        markerFocus: { zoom: 18, tilt: 30, bearing: 90, durationMs: 700 },
        campusFocus: { durationMs: 250 },
      }),
    ).toEqual({
      markerFocus: { zoom: 18, tilt: 30, bearing: 90, durationMs: 700 },
      campusFocus: { durationMs: 250 },
    });
  });

  it('falls back member by member, so a partial object cannot produce NaN', () => {
    const out = parseDefaults({ markerFocus: { zoom: 18 } });
    expect(out.markerFocus.zoom).toBe(18);
    expect(out.markerFocus.durationMs).toBe(DEFAULT_CAMERA_DEFAULTS.markerFocus.durationMs);
    expect(out.campusFocus).toEqual(DEFAULT_CAMERA_DEFAULTS.campusFocus);
  });

  it('falls back entirely when a server does not send the field', () => {
    expect(parseMapConfig(envelope({})).cameraDefaults).toEqual(DEFAULT_CAMERA_DEFAULTS);
  });
});

describe('parseMapConfig — chips, where an unroutable one is dropped', () => {
  const chip = (over: Record<string, unknown> = {}) => ({
    id: 'eskara26_view_stage',
    label: '공연',
    icon: { kind: 'emoji', emoji: '\u{1F3A4}' },
    action: {
      kind: 'focus',
      camera: { lat: 37.295129, lng: 126.971234, zoom: 17.5, tilt: 0, bearing: 0, durationMs: 500 },
      layerIds: ['eskara26_stage'],
    },
    ...over,
  });
  const parseChips = (raw: unknown[]) => parseMapConfig(envelope({ chips: raw })).chips;

  it('parses a focus chip whole', () => {
    expect(parseChips([chip()])[0]).toEqual({
      id: 'eskara26_view_stage',
      label: '공연',
      icon: { kind: 'emoji', emoji: '\u{1F3A4}' },
      action: {
        kind: 'focus',
        camera: { lat: 37.295129, lng: 126.971234, zoom: 17.5, tilt: 0, bearing: 0, durationMs: 500 },
        layerIds: ['eskara26_stage'],
      },
      isReset: false,
      list: null,
      tabs: DEFAULT_TABS,
    });
  });

  it('reads isReset, and only an explicit true', () => {
    expect(parseChips([chip({ isReset: true })])[0]?.isReset).toBe(true);
    expect(parseChips([chip()])[0]?.isReset).toBe(false);
    expect(parseChips([chip({ isReset: 'true' })])[0]?.isReset).toBe(false);
    expect(parseChips([chip({ isReset: 1 })])[0]?.isReset).toBe(false);
  });

  it('parses a webview chip', () => {
    const out = parseChips([
      chip({ action: { kind: 'webview', url: 'https://webview.skkuverse.com/skku/lostandfound' } }),
    ]);
    expect(out[0]?.action).toEqual({
      kind: 'webview',
      url: 'https://webview.skkuverse.com/skku/lostandfound',
    });
  });

  it('parses a link chip, the shared link shape', () => {
    const out = parseChips([
      chip({ action: { kind: 'link', actionType: 'route', actionValue: '/map/hssc' } }),
      chip({
        id: 'lost_found',
        action: {
          kind: 'link',
          actionType: 'webview',
          actionValue: 'https://webview.skkuverse.com/skku/lostandfound',
        },
      }),
    ]);
    expect(out.map((c) => c.action)).toEqual([
      { kind: 'link', actionType: 'route', actionValue: '/map/hssc' },
      {
        kind: 'link',
        actionType: 'webview',
        actionValue: 'https://webview.skkuverse.com/skku/lostandfound',
      },
    ]);
  });

  it('drops a link chip this build cannot dispatch', () => {
    const link = (actionType: unknown, actionValue: unknown) =>
      chip({ action: { kind: 'link', actionType, actionValue } });
    expect(
      parseChips([
        link('teleport', '/x'),
        link('content', 'some prose'),
        link('route', ''),
        link('route', 3),
        link('miniapp', '/not a target'),
      ]),
    ).toEqual([]);
  });

  it('drops a chip whose action kind this build cannot route', () => {
    expect(parseChips([chip({ action: { kind: 'nearby', origin: 'device', radiusM: 200 } })])).toEqual([]);
  });

  it('drops a focus chip whose camera has no usable coordinate', () => {
    const noCoord = { kind: 'focus', camera: { zoom: 17.5 }, layerIds: [] };
    expect(parseChips([chip({ action: noCoord })])).toEqual([]);
  });

  it('drops a focus chip whose coordinates are swapped', () => {
    const swapped = {
      kind: 'focus',
      camera: { lat: 126.971234, lng: 37.295129, zoom: 17.5, tilt: 0, bearing: 0, durationMs: 500 },
      layerIds: [],
    };
    expect(parseChips([chip({ action: swapped })])).toEqual([]);
  });

  it('drops a webview chip with no url', () => {
    expect(parseChips([chip({ action: { kind: 'webview', url: '' } })])).toEqual([]);
  });

  it('drops a chip with no id or no label, which could only render blank', () => {
    expect(parseChips([chip({ id: '' })])).toEqual([]);
    expect(parseChips([chip({ label: '' })])).toEqual([]);
  });

  it('keeps the camera-only chip, whose empty layerIds are meaningful', () => {
    const out = parseChips([chip({ action: { ...chip().action, layerIds: [] } })]);
    expect(out).toHaveLength(1);
    expect(out[0]?.action).toMatchObject({ kind: 'focus', layerIds: [] });
  });

  it('narrows icon to null rather than dropping the chip', () => {
    expect(parseChips([chip({ icon: null })])[0]?.icon).toBeNull();
    expect(parseChips([chip({ icon: { kind: 'lottie', url: 'x' } })])[0]?.icon).toBeNull();
    expect(parseChips([chip({ icon: { kind: 'emoji', emoji: '' } })])[0]?.icon).toBeNull();
  });

  it('drops only the bad chip, keeping its neighbours', () => {
    const out = parseChips([chip({ id: 'a' }), chip({ id: '' }), chip({ id: 'b' })]);
    expect(out.map((c) => c.id)).toEqual(['a', 'b']);
  });

  it('answers an empty list for a server that sends no chips at all', () => {
    expect(parseMapConfig(envelope({})).chips).toEqual([]);
  });

  it('fills a missing camera motion member from the defaults', () => {
    const bare = { kind: 'focus', camera: { lat: 37.29, lng: 126.97 }, layerIds: [] };
    const out = parseChips([chip({ action: bare })]);
    expect(out[0]?.action).toMatchObject({
      kind: 'focus',
      camera: { ...DEFAULT_CAMERA_DEFAULTS.markerFocus, lat: 37.29, lng: 126.97 },
    });
  });

  it("fills it from the RESPONSE's camera defaults, not the bundled ones", () => {
    const out = parseMapConfig(
      envelope({
        cameraDefaults: { markerFocus: { zoom: 18, tilt: 0, bearing: 0, durationMs: 900 } },
        chips: [
          chip({
            action: { kind: 'focus', camera: { lat: 37.29, lng: 126.97 }, layerIds: [] },
          }),
        ],
      }),
    ).chips;
    expect(out[0]?.action).toMatchObject({
      kind: 'focus',
      camera: { zoom: 18, durationMs: 900 },
    });
  });

  it('drops a focus chip whose layerIds are not an array', () => {
    for (const layerIds of [null, 'eskara26_stage', 3, {}]) {
      expect(parseChips([chip({ action: { ...chip().action, layerIds } })])).toEqual([]);
    }
    expect(parseChips([chip({ action: { kind: 'focus', camera: chip().action.camera } })])).toEqual(
      [],
    );
  });
});

describe('parseMapConfig — naver.styleId, the map keeps its look without the server', () => {
  const styleIdOf = (naver: unknown) =>
    parseMapConfig(envelope({ naver, layers: [layer()] })).naver.styleId;

  it('prefers the styleId on the wire, so a restyle ships without a release', () => {
    expect(styleIdOf({ styleId: 'from-server' })).toBe('from-server');
  });

  it('falls back to the bundled styleId when the wire has none', () => {
    expect(styleIdOf(undefined)).toBe(DEFAULT_NAVER_STYLE_ID);
    expect(styleIdOf({})).toBe(DEFAULT_NAVER_STYLE_ID);
    expect(styleIdOf({ styleId: null })).toBe(DEFAULT_NAVER_STYLE_ID);
    expect(styleIdOf({ styleId: '  ' })).toBe(DEFAULT_NAVER_STYLE_ID);
    expect(styleIdOf({ styleId: 7 })).toBe(DEFAULT_NAVER_STYLE_ID);
  });

  it('carries the bundled styleId in the config a failed fetch falls back to', () => {
    expect(DEFAULT_MAP_CONFIG.naver.styleId).toBe(DEFAULT_NAVER_STYLE_ID);
  });
});

describe('parseMapConfig — a chip list, which only ever degrades toward showing more', () => {
  const DAY = {
    id: 'day',
    label: '일자',
    select: 'required',
    options: [
      {
        id: 'day1',
        label: '1일차',
        window: { startAt: '2026-09-30T21:00:00.000Z', endAt: '2026-10-01T21:00:00.000Z' },
      },
      { id: 'day2', label: '2일차', window: { startAt: '2026-10-01T21:00:00.000Z', endAt: '2026-10-02T21:00:00.000Z' } },
    ],
  };
  const ORG = {
    id: 'org',
    label: '운영',
    select: 'optional',
    options: [
      { id: 'council', label: '총학생회', window: null },
      { id: 'club', label: '학생단체', window: null },
    ],
  };
  const listOf = (list: unknown) =>
    parseMapConfig(
      envelope({
        chips: [
          {
            id: 'c',
            label: '부스',
            icon: null,
            action: {
              kind: 'focus',
              camera: { lat: 37.29, lng: 126.97, zoom: 17, tilt: 0, bearing: 0, durationMs: 500 },
              layerIds: ['eskara26_booth'],
            },
            list,
          },
        ],
      }),
    ).chips[0]!.list;

  it('parses the booth list whole', () => {
    expect(listOf({ facets: [DAY, ORG], sort: { key: 'order', scopeFacetId: 'day' } })).toEqual({
      facets: [DAY, ORG],
      sort: { key: 'order', scopeFacetId: 'day' },
    });
  });

  it('reads an absent or non-object list as none', () => {
    expect(listOf(undefined)).toBeNull();
    expect(listOf('day')).toBeNull();
  });

  it('drops a facet it cannot draw, keeping the rest', () => {
    const out = listOf({
      facets: [{ ...DAY, select: 'many' }, { ...ORG, options: [{ id: 'x' }] }, { ...ORG, id: 'org2' }],
      sort: { key: 'order', scopeFacetId: null },
    });
    expect(out?.facets.map((f) => f.id)).toEqual(['org2']);
  });

  it('keeps an option whose window is malformed, with no window', () => {
    const out = listOf({
      facets: [{ ...DAY, options: [{ id: 'day1', label: '1일차', window: { startAt: 'soon' } }] }],
      sort: { key: 'order', scopeFacetId: 'day' },
    });
    expect(out?.facets[0]?.options).toEqual([{ id: 'day1', label: '1일차', window: null }]);
  });

  it("refuses an open-ended day window — a day always ends, unlike a place's hours", () => {
    const out = listOf({
      facets: [
        { ...DAY, options: [{ id: 'day1', label: '1일차', window: { startAt: '2026-09-30T21:00:00.000Z', endAt: null } }] },
      ],
      sort: { key: 'order', scopeFacetId: 'day' },
    });
    expect(out?.facets[0]?.options).toEqual([{ id: 'day1', label: '1일차', window: null }]);
  });

  it('falls back to order for an unknown sort, and clears a scope that is not a kept facet', () => {
    expect(listOf({ facets: [DAY], sort: { key: 'price' } })?.sort).toEqual({ key: 'order', scopeFacetId: null });
    expect(listOf({ facets: [DAY, ORG], sort: { key: 'order', scopeFacetId: 'org' } })?.sort).toEqual({
      key: 'order',
      scopeFacetId: 'org',
    });
    expect(listOf({ facets: [], sort: { key: 'order', scopeFacetId: 'day' } })?.sort.scopeFacetId).toBeNull();
    expect(listOf({ facets: [DAY], sort: { key: 'title', scopeFacetId: 'day' } })?.sort).toEqual({
      key: 'title',
      scopeFacetId: null,
    });
  });
});

describe('parseOverlayData — facets and orderByOption', () => {
  it('carries both through', () => {
    const out = parseOne({ facets: { day: ['day1', 'day2'], org: ['council'] }, orderByOption: { day1: 3 } });
    expect(out[0]?.facets).toEqual({ day: ['day1', 'day2'], org: ['council'] });
    expect(out[0]?.orderByOption).toEqual({ day1: 3 });
  });

  it('reads an absent or malformed value as empty, never dropping the overlay', () => {
    const out = parseOne({ facets: { day: 'day1', org: ['council', 7] }, orderByOption: { day1: 'x', day2: 4 } });
    expect(out[0]?.facets).toEqual({ org: ['council'] });
    expect(out[0]?.orderByOption).toEqual({ day2: 4 });
    const bare = parseOne();
    expect(bare[0]?.facets).toEqual({});
    expect(bare[0]?.orderByOption).toEqual({});
  });
});
