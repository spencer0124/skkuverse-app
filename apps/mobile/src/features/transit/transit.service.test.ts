import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openPlaceAsScreen, openTransitLine, openTransitStation, pendingTransitSheet } from './transit.service';

const navigation = vi.hoisted(() => ({ dismissTo: vi.fn(), push: vi.fn(), markTabSwitch: vi.fn(), openMapAtPlace: vi.fn() }));
vi.mock('expo-router', () => ({ router: { dismissTo: navigation.dismissTo, push: navigation.push } }));
vi.mock('@/platform/analytics', () => ({ markTabSwitch: navigation.markTabSwitch }));
vi.mock('@/features/map/map.service', () => ({ openMapAtPlace: navigation.openMapAtPlace }));

beforeEach(() => {
  navigation.dismissTo.mockClear();
  navigation.push.mockClear();
  navigation.markTabSwitch.mockClear();
  navigation.openMapAtPlace.mockClear();
  pendingTransitSheet.consume();
});

describe.each(['native-tabs', 'shared-map'] as const)('opening a transit sheet under the %s shell', (shell) => {
  beforeEach(() => {
    vi.doMock('@/bootstrap/shell.service', () => ({ SHELL: shell }));
  });

  it('leaves a line for the transit tab and lands on it', () => {
    openTransitLine('jongro07', 'tab');

    expect(pendingTransitSheet.consume()).toStrictEqual({ kind: 'line', groupId: 'jongro07', source: 'tab' });
    expect(navigation.markTabSwitch).toHaveBeenCalledWith('transit', 'sheet');
    expect(navigation.dismissTo).toHaveBeenCalledWith('/(tabs)/transit');
  });

  it('leaves a station, on the line the route named, and lands on the tab', () => {
    openTransitStation('jeongja', 'D1', 'sdui');

    expect(pendingTransitSheet.consume()).toStrictEqual({ kind: 'subway_station', stationId: 'jeongja', line: 'D1', source: 'sdui' });
    expect(navigation.dismissTo).toHaveBeenCalledWith('/(tabs)/transit');
  });

  it('carries no line, and the source other, when the route named neither', () => {
    openTransitLine('hssc');
    const line = pendingTransitSheet.consume();
    openTransitStation('hyehwa');

    expect(line).toStrictEqual({ kind: 'line', groupId: 'hssc', source: 'other' });
    expect(pendingTransitSheet.consume()).toStrictEqual({ kind: 'subway_station', stationId: 'hyehwa', source: 'other' });
  });
});

describe('openPlaceAsScreen: a place a page opens under the native tabs', () => {
  const ROUTE = { href: '/routes/[routeId]', params: { routeId: 'a', source: 'return' } };

  it('pushes a station as its own screen over the page, so back returns to the page', () => {
    openPlaceAsScreen({ kind: 'subway_station', placeId: '0150' }, 'schedule_boarding', ROUTE);

    expect(navigation.push).toHaveBeenCalledWith('/subway?station=0150&source=schedule_boarding');
    expect(navigation.openMapAtPlace).not.toHaveBeenCalled();
  });

  it('opens anything else, and a station no page asked for, on the map as before', () => {
    openPlaceAsScreen({ kind: 'skku_building', placeId: '31' }, 'route_detail', ROUTE);
    openPlaceAsScreen({ kind: 'subway_station', placeId: '0150' }, 'sdui');

    expect(navigation.openMapAtPlace).toHaveBeenNthCalledWith(1, { kind: 'skku_building', placeId: '31' }, 'route_detail');
    expect(navigation.openMapAtPlace).toHaveBeenNthCalledWith(2, { kind: 'subway_station', placeId: '0150' }, 'sdui');
    expect(navigation.push).not.toHaveBeenCalled();
  });
});
