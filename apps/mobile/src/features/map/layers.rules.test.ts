import { describe, it, expect } from 'vitest';
import type { MapLayerDef } from './map-config.types';
import {
  defaultVisibleAt,
  festivalLayerIdsOf,
  isFestivalLayer,
  isLayerDimmed,
  isLayerVisible,
  tabDefaultLens,
  visibleFestivalLayerKey,
  type LayerVisibilityInputs,
} from './layers.rules';
import { DEFAULT_TABS } from './map.constants';

const layer = (over: Partial<MapLayerDef> & { id: string }): MapLayerDef => ({
  label: over.id,
  defaultVisibleWhen: { kind: 'always' },
  endpoint: '/map/overlays/event',
  chipGroupId: 'eskara-2026',
  userConfigurable: true,
  tabs: DEFAULT_TABS,
  ...over,
});

const LAYERS: MapLayerDef[] = [
  layer({ id: 'building_numbers', chipGroupId: null, endpoint: '/map/overlays/campus' }),
  layer({ id: 'building_labels', chipGroupId: null, endpoint: '/map/overlays/campus' }),
  layer({ id: 'eskara26_stage' }),
  layer({
    id: 'eskara26_bar',
    defaultVisibleWhen: { kind: 'scheduled', windows: [{ startMinutes: 18 * 60, endMinutes: 0 }] },
  }),
  layer({ id: 'eskara26_food' }),
  layer({
    id: 'eskara26_booth',
    defaultVisibleWhen: { kind: 'scheduled', windows: [{ startMinutes: 11 * 60, endMinutes: 18 * 60 }] },
  }),
  layer({ id: 'eskara26_facility', defaultVisibleWhen: { kind: 'never' } }),
  layer({ id: 'eskara26_etc' }),
];

const byId = (id: string) => LAYERS.find((l) => l.id === id)!;



const NOON = Date.parse('2026-08-28T12:00:00+09:00');
const DUSK = Date.parse('2026-08-28T19:00:00+09:00');

const state = (
  overrides: Record<string, boolean> = {},
  chip: { id: string; visibility: Record<string, boolean> } | null = null,
): LayerVisibilityInputs => ({ stackLens: chip?.visibility ?? {}, userToggles: overrides, tabDefault: {} });


describe('isFestivalLayer — the discriminator', () => {
  it('reads a layer in a chip group as festival', () => {
    expect(isFestivalLayer(byId('eskara26_stage'))).toBe(true);
  });

  it('reads a layer in no chip group as permanent', () => {
    expect(isFestivalLayer(byId('building_numbers'))).toBe(false);
  });

  it('reads the declared group alone, whatever endpoint the layer shares', () => {
    const shared = '/map/overlays/shared';

    expect(isFestivalLayer(layer({ id: 'a', endpoint: shared, chipGroupId: 'eskara-2026' }))).toBe(true);
    expect(isFestivalLayer(layer({ id: 'b', endpoint: shared, chipGroupId: null }))).toBe(false);
    expect(isFestivalLayer(layer({ id: 'c', endpoint: '/map/overlays/campus', chipGroupId: 'eskara-2026' }))).toBe(true);
  });
});

describe('defaultVisibleAt — the last tier, and the only one that moves', () => {
  it('reads always and never as themselves, at any hour', () => {
    expect(defaultVisibleAt(byId('eskara26_stage'), NOON)).toBe(true);
    expect(defaultVisibleAt(byId('eskara26_stage'), DUSK)).toBe(true);
    expect(defaultVisibleAt(byId('eskara26_facility'), NOON)).toBe(false);
    expect(defaultVisibleAt(byId('eskara26_facility'), DUSK)).toBe(false);
  });

  it('splits 주점 and 부스 across the day — the whole point of the feature', () => {
    expect(defaultVisibleAt(byId('eskara26_booth'), NOON)).toBe(true);
    expect(defaultVisibleAt(byId('eskara26_bar'), NOON)).toBe(false);

    expect(defaultVisibleAt(byId('eskara26_booth'), DUSK)).toBe(false);
    expect(defaultVisibleAt(byId('eskara26_bar'), DUSK)).toBe(true);
  });

  it('reads an UNREADABLE declaration as off, not as on all day', () => {
    const unreadable = layer({ id: 'future', defaultVisibleWhen: null });
    expect(defaultVisibleAt(unreadable, NOON)).toBe(false);
    expect(defaultVisibleAt(unreadable, DUSK)).toBe(false);
  });

  it('reads a scheduled layer with no windows as off', () => {
    const empty = layer({ id: 'x', defaultVisibleWhen: { kind: 'scheduled', windows: [] } });
    expect(defaultVisibleAt(empty, NOON)).toBe(false);
  });
});

describe('isLayerVisible — four tiers, in order', () => {
  it('falls through to the schedule when the user has said nothing', () => {
    expect(isLayerVisible(byId('eskara26_bar'), state(), NOON)).toBe(false);
    expect(isLayerVisible(byId('eskara26_bar'), state(), DUSK)).toBe(true);
  });

  it('lets the user override the schedule', () => {
    const on = state({ eskara26_bar: true });
    expect(isLayerVisible(byId('eskara26_bar'), on, NOON)).toBe(true);

    const off = state({ eskara26_booth: false });
    expect(isLayerVisible(byId('eskara26_booth'), off, NOON)).toBe(false);
  });

  it('lets a chip narrowing shadow the user override', () => {
    const narrowed = state(
      { eskara26_bar: true },
      { id: 'eskara26_view_stage', visibility: { eskara26_bar: false } },
    );
    expect(isLayerVisible(byId('eskara26_bar'), narrowed, NOON)).toBe(false);
  });

  it('leaves the override intact underneath, so dropping the chip restores it', () => {
    const overrides = { eskara26_facility: true };
    const narrowed = state(overrides, {
      id: 'eskara26_view_bar',
      visibility: { eskara26_facility: false },
    });
    expect(isLayerVisible(byId('eskara26_facility'), narrowed, DUSK)).toBe(false);
    expect(isLayerVisible(byId('eskara26_facility'), state(overrides), DUSK)).toBe(true);
  });

  it('lets a forced layer outrank even a chip', () => {
    const locked = layer({ id: 'eskara26_stage', userConfigurable: false });
    const narrowed = state(
      { eskara26_stage: false },
      { id: 'c', visibility: { eskara26_stage: false } },
    );
    expect(isLayerVisible(locked, narrowed, NOON)).toBe(true);
  });

  it('ignores a chip entry for a different layer', () => {
    const narrowed = state({}, { id: 'c', visibility: { eskara26_stage: false } });
    expect(isLayerVisible(byId('eskara26_booth'), narrowed, NOON)).toBe(true);
  });
});


describe('isLayerVisible — the stack lens and the tab default', () => {
  const inputs = (over: Partial<LayerVisibilityInputs> = {}): LayerVisibilityInputs => ({
    stackLens: {},
    userToggles: {},
    tabDefault: {},
    ...over,
  });

  it('lets an open task draw a layer the user turned off', () => {
    const lens = inputs({ stackLens: { eskara26_bar: true }, userToggles: { eskara26_bar: false } });
    expect(isLayerVisible(byId('eskara26_bar'), lens, NOON)).toBe(true);
  });

  it('lets a user toggle outrank the tab default', () => {
    const lens = inputs({ userToggles: { eskara26_stage: true }, tabDefault: { eskara26_stage: false } });
    expect(isLayerVisible(byId('eskara26_stage'), lens, NOON)).toBe(true);
  });

  it('lets the tab default outrank the schedule', () => {
    expect(isLayerVisible(byId('eskara26_stage'), inputs({ tabDefault: { eskara26_stage: false } }), NOON)).toBe(
      false,
    );
    expect(isLayerVisible(byId('eskara26_bar'), inputs({ tabDefault: { eskara26_bar: true } }), NOON)).toBe(true);
  });

  it('keeps a locked layer on its schedule over every lens', () => {
    const locked = layer({ id: 'eskara26_stage', userConfigurable: false });
    const lens = inputs({
      stackLens: { eskara26_stage: false },
      userToggles: { eskara26_stage: false },
      tabDefault: { eskara26_stage: false },
    });
    expect(isLayerVisible(locked, lens, NOON)).toBe(true);
  });
});

describe('tabDefaultLens — a layer draws by default in the tabs it names', () => {
  const SERVED: MapLayerDef[] = [
    layer({ id: 'building_numbers', chipGroupId: null, tabs: ['map', 'transit'] }),
    layer({ id: 'eskara26_stage', tabs: ['map'] }),
    layer({ id: 'eskara26_bar' }),
    layer({ id: 'route_hssc', chipGroupId: null, tabs: ['transit'] }),
    layer({ id: 'retired', chipGroupId: null, tabs: [] }),
  ];

  it('hides in the transit tab every layer that leaves it out, an absent list included', () => {
    expect(tabDefaultLens('transit', SERVED)).toEqual({
      eskara26_stage: false,
      eskara26_bar: false,
      retired: false,
    });
  });

  it('hides the transit-only layers in the map tab', () => {
    expect(tabDefaultLens('map', SERVED)).toEqual({ route_hssc: false, retired: false });
  });

  it('changes nothing in the map tab for a config that predates the field', () => {
    expect(tabDefaultLens('map', LAYERS)).toEqual({});
  });

  it('leaves a kept layer to its schedule', () => {
    const lens = { stackLens: {}, userToggles: {}, tabDefault: tabDefaultLens('transit', SERVED) };
    const evening = layer({
      id: 'route_hssc',
      tabs: ['transit'],
      defaultVisibleWhen: { kind: 'scheduled', windows: [{ startMinutes: 18 * 60, endMinutes: 0 }] },
    });
    expect(isLayerVisible(evening, lens, NOON)).toBe(false);
    expect(isLayerVisible(evening, lens, DUSK)).toBe(true);
  });
});

describe('isLayerDimmed — an open task comes first', () => {
  const lens = (stackLens: Record<string, boolean>, userToggles: Record<string, boolean> = {}) => ({
    stackLens,
    userToggles,
    tabDefault: {},
  });

  it('dims a shared layer while a dimming lens is open', () => {
    expect(isLayerDimmed(byId('building_numbers'), lens({ route_hssc: true }), true)).toBe(true);
  });

  it('never dims without a dimming lens', () => {
    expect(isLayerDimmed(byId('building_numbers'), lens({ route_hssc: true }), false)).toBe(false);
  });

  it('never dims a layer the task itself names', () => {
    expect(isLayerDimmed(byId('eskara26_bar'), lens({ eskara26_bar: true }), true)).toBe(false);
  });

  it('never dims a layer the user turned on', () => {
    expect(isLayerDimmed(byId('building_numbers'), lens({}, { building_numbers: true }), true)).toBe(false);
  });
});


describe('visibleFestivalLayerKey — the festival layers whose pins collide, and only those', () => {
  const NO_LENS: LayerVisibilityInputs = { stackLens: {}, userToggles: {}, tabDefault: {} };
  const NOON_KST = Date.parse('2026-09-16T12:00:00+09:00');
  const visibleAtNoon = (inputs: LayerVisibilityInputs) =>
    [...festivalLayerIdsOf(visibleFestivalLayerKey(LAYERS, inputs, NOON_KST))];

  it('keeps every visible festival layer in config order and never a building layer', () => {
    expect(visibleAtNoon(NO_LENS)).toEqual(['eskara26_stage', 'eskara26_food', 'eskara26_booth', 'eskara26_etc']);
  });

  it('leaves out a building layer even when it is shown', () => {
    expect(visibleAtNoon({ ...NO_LENS, userToggles: { building_numbers: true } })).not.toContain('building_numbers');
  });

  it('follows a toggle on a festival layer', () => {
    expect(visibleAtNoon({ ...NO_LENS, userToggles: { eskara26_food: false, eskara26_facility: true } })).toEqual([
      'eskara26_stage',
      'eskara26_booth',
      'eskara26_facility',
      'eskara26_etc',
    ]);
  });

  it('reads an empty key as no layer', () => {
    expect([...festivalLayerIdsOf(visibleFestivalLayerKey([], NO_LENS, NOON_KST))]).toEqual([]);
  });
});
