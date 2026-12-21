import { describe, it, expect } from 'vitest';
import { parseOrThrow } from '@skkuverse/shared';
import { mapConfigSchema } from './map-config.schema';
import { DEFAULT_TABS } from './map.constants';

const parseConfig = (data: unknown) => parseOrThrow(mapConfigSchema, data, 'map.config');

const layer = (over: Record<string, unknown> = {}) => ({
  id: 'l1',
  label: 'L',
  defaultVisibleWhen: { kind: 'always' },
  endpoint: '/x',
  ...over,
});

const chip = (over: Record<string, unknown> = {}) => ({
  id: 'building_map',
  label: '건물지도',
  icon: null,
  action: { kind: 'link', actionType: 'route', actionValue: '/building-map' },
  ...over,
});

const parseLayer = (over: Record<string, unknown>) => parseConfig({ layers: [layer(over)] }).layers[0];
const parseChips = (over: Record<string, unknown>) => parseConfig({ chips: [chip(over)] }).chips;

describe('layer tabs', () => {
  it('reads an absent list as the default tabs, so the layer is a map-tab layer', () => {
    expect(parseLayer({})?.tabs).toEqual(DEFAULT_TABS);
  });

  it('reads both tabs', () => {
    expect(parseLayer({ tabs: ['map', 'transit'] })?.tabs).toEqual(['map', 'transit']);
    expect(parseLayer({ tabs: ['transit'] })?.tabs).toEqual(['transit']);
  });

  it('drops a tab id this build does not know and keeps the rest', () => {
    expect(parseLayer({ tabs: ['transit', 'bike', 3] })?.tabs).toEqual(['transit']);
  });

  it('keeps an explicit empty list, which no tab draws by default', () => {
    expect(parseLayer({ tabs: [] })?.tabs).toEqual([]);
  });

  it('reads a list that is not a list as absent', () => {
    expect(parseLayer({ tabs: 'transit' })?.tabs).toEqual(DEFAULT_TABS);
    expect(parseLayer({ tabs: null })?.tabs).toEqual(DEFAULT_TABS);
  });
});

describe('chip tabs and opensIn', () => {
  it('reads the default tabs and no opensIn on a chip that names neither', () => {
    const [out] = parseChips({});
    expect(out?.tabs).toEqual(DEFAULT_TABS);
    expect(out).not.toHaveProperty('opensIn');
  });

  it('reads tabs, dropping an unknown id', () => {
    expect(parseChips({ tabs: ['map', 'transit', 'bike'] })[0]?.tabs).toEqual(['map', 'transit']);
  });

  it('reads opensIn', () => {
    expect(parseChips({ opensIn: 'transit' })[0]?.opensIn).toBe('transit');
    expect(parseChips({ opensIn: null })[0]).not.toHaveProperty('opensIn');
  });

  it('drops a chip that runs in a tab this build does not have', () => {
    expect(parseChips({ opensIn: 'bike' })).toEqual([]);
    expect(parseChips({ opensIn: 3 })).toEqual([]);
  });
});

describe('the layers chip action', () => {
  const CAMERA = { lat: 37.5876, lng: 126.9935, zoom: 16, tilt: 0, bearing: 0, durationMs: 400 };
  const layersAction = (over: Record<string, unknown> = {}) => ({
    action: { kind: 'layers', layerIds: ['hssc_route', 'jongro02_route'], camera: null, ...over },
  });

  it('reads the layers it turns on, and a null camera as no move', () => {
    const [out] = parseChips(layersAction());

    expect(out?.action).toEqual({ kind: 'layers', layerIds: ['hssc_route', 'jongro02_route'], camera: null });
  });

  it('reads a camera to move to', () => {
    const [out] = parseChips(layersAction({ camera: CAMERA }));

    expect(out?.action).toEqual({ kind: 'layers', layerIds: ['hssc_route', 'jongro02_route'], camera: CAMERA });
  });

  it('drops a chip whose layer list is not a list, or whose camera names no position', () => {
    const dropped = [
      parseChips(layersAction({ layerIds: 'hssc_route' })),
      parseChips(layersAction({ camera: { zoom: 16 } })),
    ];

    expect(dropped).toEqual([[], []]);
  });

  it('keeps the string ids of a list and leaves the rest out', () => {
    const [out] = parseChips(layersAction({ layerIds: ['hssc_route', 3, '', null] }));

    expect(out?.action).toMatchObject({ layerIds: ['hssc_route'] });
  });
});
