import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mapChipLinkQueue, mapPlaceLinkQueue, useMapNavStore, useMapStore } from './map.store';
import { EMPTY_TASK, activeChip, topEntry } from './map-task.rules';

vi.mock('react-native-mmkv', () => ({
  createMMKV: () => ({
    getString: () => null,
    set: () => {},
    remove: () => {},
  }),
}));

const BAR_ONLY = {
  eskara26_stage: false,
  eskara26_bar: true,
  eskara26_facility: false,
};

const store = () => useMapStore.getState();

const setChip = (id: string, visibility: Record<string, boolean>) =>
  store().dispatchTask('map', {
    type: 'select',
    request: { kind: 'chip', chipId: id },
    key: `chip:${id}`,
    layers: visibility,
    detent: 'mid',
  });
const clearChip = () => store().dispatchTask('map', { type: 'releaseChip' });
const chip = () => {
  const c = activeChip(store().tasks.map);
  return c && { id: c.request.chipId, visibility: c.layers };
};

beforeEach(() => {
  useMapStore.setState({
    userToggles: {},
    tasks: { map: EMPTY_TASK, transit: EMPTY_TASK },
    activeTab: 'map',
    suggestionsSilenced: false,
  });
});

describe('a fresh store has no opinion about anything', () => {
  it('starts with no user toggles and no chip', () => {
    expect(store().userToggles).toEqual({});
    expect(chip()).toBeNull();
  });
});

describe('setChip — a narrowing that shadows rather than assigns', () => {
  it('records the tap without touching what the user chose', () => {
    store().setLayerOverride('eskara26_facility', true);
    setChip('eskara26_view_bar', BAR_ONLY);

    expect(chip()).toEqual({ id: 'eskara26_view_bar', visibility: BAR_ONLY });
    expect(store().userToggles.eskara26_facility).toBe(true);
  });

  it('replaces one narrowing with the next rather than merging them', () => {
    setChip('eskara26_view_bar', BAR_ONLY);
    setChip('eskara26_view_stage', { eskara26_stage: true, eskara26_bar: false });

    expect(chip()?.id).toBe('eskara26_view_stage');
    expect(chip()?.visibility).toEqual({
      eskara26_stage: true,
      eskara26_bar: false,
    });
  });
});

describe('clearChip — 편의시설 comes back on', () => {
  it('restores what the user had, not what the server ships', () => {
    store().setLayerOverride('eskara26_facility', true);
    setChip('eskara26_view_bar', BAR_ONLY);
    clearChip();

    expect(chip()).toBeNull();
    expect(store().userToggles.eskara26_facility).toBe(true);
  });

  it('leaves a layer the user never touched with no entry at all', () => {
    setChip('eskara26_view_bar', BAR_ONLY);
    clearChip();

    expect(store().userToggles).not.toHaveProperty('eskara26_bar');
    expect(store().userToggles).not.toHaveProperty('eskara26_stage');
  });

  it('is a no-op when nothing was narrowed', () => {
    store().setLayerOverride('eskara26_bar', false);
    clearChip();
    expect(store().userToggles).toEqual({ eskara26_bar: false });
  });
});

describe('setLayerOverride — a hand edit takes the view as it stands', () => {
  it('records exactly what it was asked for', () => {
    store().setLayerOverride('eskara26_bar', false);
    expect(store().userToggles.eskara26_bar).toBe(false);
  });

  it('commits the active chip before writing, so nothing else jumps', () => {
    setChip('eskara26_view_bar', BAR_ONLY);
    store().setLayerOverride('eskara26_facility', true);

    expect(chip()).toBeNull();
    expect(store().userToggles).toEqual({ ...BAR_ONLY, eskara26_facility: true });
  });

  it('lets the tapped layer win over the chip value it is committing', () => {
    setChip('eskara26_view_bar', BAR_ONLY);
    store().setLayerOverride('eskara26_bar', false);

    expect(store().userToggles.eskara26_bar).toBe(false);
  });

  it('accepts an id no config served, because nothing is seeded any more', () => {
    store().setLayerOverride('eskara27_ghost', true);
    expect(store().userToggles.eskara27_ghost).toBe(true);
  });
});

describe('one task per tab', () => {
  it('starts both tabs with an empty stack', () => {
    expect(store().tasks).toEqual({ map: EMPTY_TASK, transit: EMPTY_TASK });
  });

  it('writes only the tab it is dispatched to', () => {
    store().dispatchTask('transit', {
      type: 'push',
      request: { kind: 'line', groupId: 'hssc', source: 'tab' },
      key: 'line:hssc',
      layers: {},
      detent: 'max',
    });

    expect(topEntry(store().tasks.transit)?.request).toEqual({ kind: 'line', groupId: 'hssc', source: 'tab' });
    expect(store().tasks.map).toBe(EMPTY_TASK);
  });

  it('keeps the tasks object when an action changes nothing', () => {
    const before = store().tasks;
    store().dispatchTask('map', { type: 'pop' });
    expect(store().tasks).toBe(before);
  });
});

describe('setLayerOverride releases the focused tab\'s chip alone', () => {
  it('leaves the other tab\'s chip on', () => {
    store().dispatchTask('transit', {
      type: 'select',
      request: { kind: 'chip', chipId: 'shuttles' },
      key: 'chip:shuttles',
      layers: { route_hssc: true },
      detent: 'mid',
    });
    setChip('eskara26_view_bar', BAR_ONLY);

    store().setLayerOverride('eskara26_facility', true);

    expect(chip()).toBeNull();
    expect(activeChip(store().tasks.transit)?.request.chipId).toBe('shuttles');
    expect(store().userToggles).toEqual({ ...BAR_ONLY, eskara26_facility: true });
  });

  it('keeps a sheet open above the chip', () => {
    setChip('eskara26_view_bar', BAR_ONLY);
    store().dispatchTask('map', {
      type: 'push',
      request: { kind: 'event', placeId: 'eskara26-bar-1', source: 'pin' },
      key: 'event:eskara26-bar-1',
      layers: {},
      detent: 'min',
    });

    store().setLayerOverride('eskara26_bar', false);

    expect(store().tasks.map.stack.map((e) => e.request.kind)).toEqual(['event']);
  });
});

describe('the session silence and the focused tab', () => {
  it('starts unsilenced and silences on a toggle pick', () => {
    expect(store().suggestionsSilenced).toBe(false);
    store().silenceSuggestions();
    expect(store().suggestionsSilenced).toBe(true);
  });

  it('starts on the map tab and follows the shell', () => {
    expect(store().activeTab).toBe('map');
    store().setActiveTab('transit');
    expect(store().activeTab).toBe('transit');
  });
});

describe('the place link queue', () => {
  beforeEach(() => {
    mapPlaceLinkQueue.consume('map');
    mapPlaceLinkQueue.consume('transit');
  });

  it('hands a link to the tab it names, once, and keeps it from the other tab', () => {
    mapPlaceLinkQueue.set({ kind: 'bus_stop', placeId: 'seoul-01592', tab: 'transit' });

    expect(mapPlaceLinkQueue.consume('map')).toBeNull();
    expect(mapPlaceLinkQueue.consume('transit')).toStrictEqual({ kind: 'bus_stop', placeId: 'seoul-01592', tab: 'transit' });
    expect(mapPlaceLinkQueue.consume('transit')).toBeNull();
  });

  it('hands a bare id out as the event place it addresses', () => {
    mapPlaceLinkQueue.set({ kind: null, placeId: 'booth-1', tab: 'map' });

    expect(mapPlaceLinkQueue.consume('map')).toStrictEqual({ kind: 'event', placeId: 'booth-1', tab: 'map' });
  });

  it('tells a subscriber on every set', () => {
    const listener = vi.fn();
    const unsubscribe = mapPlaceLinkQueue.subscribe(listener);

    mapPlaceLinkQueue.set({ kind: null, placeId: 'booth-1', tab: 'map' });
    unsubscribe();
    mapPlaceLinkQueue.set({ kind: null, placeId: 'booth-2', tab: 'map' });

    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('the chip link queue', () => {
  beforeEach(() => {
    mapChipLinkQueue.consume();
  });

  it('hands the last chip link out once', () => {
    mapChipLinkQueue.set({ chipId: 'first', source: 'deeplink' });
    mapChipLinkQueue.set({ chipId: 'eskara_food', source: 'push' });

    expect(mapChipLinkQueue.consume()).toStrictEqual({ chipId: 'eskara_food', source: 'push' });
    expect(mapChipLinkQueue.consume()).toBeNull();
  });

  it('tells a subscriber on every set', () => {
    const listener = vi.fn();
    const unsubscribe = mapChipLinkQueue.subscribe(listener);

    mapChipLinkQueue.set({ chipId: 'a', source: 'deeplink' });
    unsubscribe();
    mapChipLinkQueue.set({ chipId: 'b', source: 'deeplink' });

    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('the search hand-off', () => {
  const PAYLOAD = { kind: 'building', skkuId: 101, tab: 'transit' } as const;

  beforeEach(() => {
    useMapNavStore.getState().consumePendingNavPayload('map');
    useMapNavStore.getState().consumePendingNavPayload('transit');
  });

  it('hands a building to the tab beneath the search, once, and keeps it from the other tab', () => {
    useMapNavStore.getState().setPendingNavPayload(PAYLOAD);

    expect(useMapNavStore.getState().consumePendingNavPayload('map')).toBeNull();
    expect(useMapNavStore.getState().consumePendingNavPayload('transit')).toStrictEqual(PAYLOAD);
    expect(useMapNavStore.getState().consumePendingNavPayload('transit')).toBeNull();
  });
});
