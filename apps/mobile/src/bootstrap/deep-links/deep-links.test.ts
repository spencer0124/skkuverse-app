import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '@skkuverse/shared';
import { ALLOWED_PATHS } from './deep-links.rules';
import { redirectSystemPath } from './deep-links.service';
import { redirectSystemPath as routeRedirect } from '../../../app/+native-intent';

const pending = vi.hoisted(() => ({
  notice: vi.fn(),
  sharedNotice: vi.fn(),
  miniApp: vi.fn(),
  mapPlace: vi.fn(),
  mapChip: vi.fn(),
  transitLine: vi.fn(),
  track: vi.fn(),
}));

vi.mock('@/features/notices/notices.service', () => ({
  pendingExternalNoticeLink: { set: pending.notice },
}));
vi.mock('@/features/notices/share-link/share-link.service', () => ({
  pendingSharedNoticeLink: { set: pending.sharedNotice },
}));
vi.mock('@/features/web/web.service', () => ({ pendingMiniAppLink: { set: pending.miniApp } }));
vi.mock('@/features/map/map.service', () => ({
  pendingMapPlaceLink: { set: pending.mapPlace },
  pendingMapChipLink: { set: pending.mapChip },
}));
vi.mock('@/features/transit/transit.service', () => ({ pendingTransitSheet: { set: pending.transitLine } }));
vi.mock('@/platform/analytics', () => ({ track: pending.track }));

beforeEach(() => {
  for (const fn of Object.values(pending)) fn.mockClear();
  useSettingsStore.setState({ lastTab: 'transit' });
});

const warm = (path: string) => redirectSystemPath({ path, initial: false });
const cold = (path: string) => redirectSystemPath({ path, initial: true });

describe('redirectSystemPath', () => {
  it.each([
    ['/home', '/(tabs)/home'],
    ['/campus', '/(tabs)/campus'],
    ['/transit', '/(tabs)/transit'],
    ['/map/hssc', '/map/hssc'],
    ['/search', '/search'],
    ['/taxi', '/taxi'],
  ])('routes the allowed path %s to %s, cold and warm', (path, expected) => {
    expect(warm(path)).toBe(expected);
    expect(cold(path)).toBe(expected);
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'static',
      via: 'deeplink',
      item_id: path,
      src: undefined,
    });
  });

  it.each(ALLOWED_PATHS)('opens the allowed path %s from both skkuverse spellings', (path) => {
    for (const url of [`skkuverse://${path.slice(1)}`, `skkuverse://${path}`]) {
      expect(cold(url), url).toBe(cold(path));
      expect(pending.track).toHaveBeenLastCalledWith('link_open', {
        kind: 'static',
        via: 'deeplink',
        item_id: path,
        src: undefined,
      });
    }
  });

  it.each([
    '/webview',
    '/bus/realtime',
    '/bus/schedule',
    '/login',
    '/onboarding',
    '/sds-states',
    '/this-week',
    '/nowhere',
    '/taxi/new',
    '/taxi/Zk3fQ9aB',
    '/taxi/',
  ])(
    'sends the blocked path %s home',
    (path) => {
      expect(warm(path)).toBe('/(tabs)/home');
      expect(cold(path)).toBe('/(tabs)/home');
      expect(pending.track).toHaveBeenLastCalledWith('link_open', {
        kind: 'blocked',
        via: 'deeplink',
        item_id: path,
        src: undefined,
      });
    },
  );

  it('restores the last tab on a cold bare /, and goes home on a warm one', () => {
    expect(cold('/')).toBe('/(tabs)/transit');
    expect(warm('/')).toBe('/(tabs)/home');
    expect(pending.track).not.toHaveBeenCalled();
  });

  it('falls back to home on a cold bare / whose last tab is unreadable', () => {
    useSettingsStore.setState({ lastTab: 'gone' as never });

    expect(cold('/')).toBe('/(tabs)/home');
  });

  it('intercepts a notice and leaves it for the notices consumer', () => {
    const route = warm('/notices/cse-dept/5847');

    expect(route).toBe('/(tabs)/notices');
    expect(pending.notice).toHaveBeenCalledWith({
      sourceId: 'cse-dept',
      articleNo: '5847',
      source: 'universal_link',
    });
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'notice',
      via: 'deeplink',
      item_id: 'cse-dept/5847',
      src: undefined,
    });
  });

  it.each(['/notices/cse/5847/extra', '/notices/CSE/5847', '/notices/cse/abc'])(
    'does not intercept the malformed notice path %s',
    (path) => {
      expect(warm(path)).toBe('/(tabs)/home');
      expect(pending.notice).not.toHaveBeenCalled();
    },
  );

  it('strips the shared-link prefix, from a full cold URL and a warm pathname alike', () => {
    expect(cold('skkuverse:///p/notices/cse/1')).toBe('/(tabs)/notices');
    expect(warm('/p/notices/cse/1')).toBe('/(tabs)/notices');
    expect(pending.notice).toHaveBeenCalledTimes(2);
  });

  it.each(['Hb3kQ9xA', 'a_B-9zZ0', '--______', 'ABCDEFGH', '12345678', 'cse-dept'])(
    'leaves the share code %s for the notices consumer, case kept, and logs nothing yet',
    (code) => {
      expect(warm(`/notices/${code}`)).toBe('/(tabs)/notices');
      expect(cold(`/notices/${code}`)).toBe('/(tabs)/notices');
      expect(pending.sharedNotice).toHaveBeenNthCalledWith(1, { shareCode: code });
      expect(pending.sharedNotice).toHaveBeenNthCalledWith(2, { shareCode: code });
      expect(pending.notice).not.toHaveBeenCalled();
      expect(pending.track).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['https://skkuverse.com/p/notices/Hb3kQ9xA', 'Hb3kQ9xA'],
    ['skkuverse://notices/a_B-9zZ0', 'a_B-9zZ0'],
    ['skkuverse:///notices/a_B-9zZ0', 'a_B-9zZ0'],
  ])('reads the share code from the full cold URL %s', (url, code) => {
    expect(cold(url)).toBe('/(tabs)/notices');
    expect(pending.sharedNotice).toHaveBeenCalledWith({ shareCode: code });
  });

  it('strips the shared-link prefix from a warm share-code path and carries its campaign tag', () => {
    const route = warm('/p/notices/Hb3kQ9xA?src=poster_a');

    expect(route).toBe('/(tabs)/notices');
    expect(pending.sharedNotice).toHaveBeenCalledWith({ shareCode: 'Hb3kQ9xA', src: 'poster_a' });
  });

  it.each(['/notices/abcdefgh/12345678', '/notices/cse-dept/5847'])(
    'reads %s as a notice by article, never as a share code',
    (path) => {
      const route = warm(path);

      expect(route).toBe('/(tabs)/notices');
      expect(pending.notice).toHaveBeenCalledTimes(1);
      expect(pending.sharedNotice).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['/notices/Hb3kQ9x', '/notices/Hb3kQ9x'],
    ['/notices/Hb3kQ9xAb', '/notices/Hb3kQ9xAb'],
    ['/notices/Hb3k.9xA', '/notices/Hb3k.9xA'],
    ['/notices/Hb3kQ9xA/', '/notices/Hb3kQ9xA/'],
    ['/notices/Hb3k%209xA', '/notices/Hb3k%209xA'],
    ['/notices/Hb3kQ9xA/extra', '/notices/Hb3kQ9xA/extra'],
  ])('sends the malformed share-code path %s home as blocked', (path, logged) => {
    expect(warm(path)).toBe('/(tabs)/home');
    expect(cold(path)).toBe('/(tabs)/home');
    expect(pending.sharedNotice).not.toHaveBeenCalled();
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'blocked',
      via: 'deeplink',
      item_id: logged,
      src: undefined,
    });
  });

  it('intercepts a mini app by shape and leaves its target for the consumer', () => {
    const route = warm('/m/hssc/floor/3');

    expect(route).toBe('/(tabs)/home');
    expect(pending.miniApp).toHaveBeenCalledTimes(1);
    expect(pending.miniApp.mock.calls[0]?.[0]).toMatchObject({ id: 'hssc' });
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'miniapp',
      via: 'deeplink',
      item_id: 'hssc',
      src: undefined,
    });
  });

  it('intercepts the map with a place and leaves the place for the campus screen', () => {
    const route = warm('/map?place=skku_building:hall-1');

    expect(route).toBe('/(tabs)/campus');
    expect(pending.mapPlace).toHaveBeenCalledWith({ kind: 'skku_building', placeId: 'hall-1', tab: 'map' });
  });

  it('opens the campus tab with no place for a map link whose place is unknown or missing', () => {
    expect(warm('/map?place=future_kind:x')).toBe('/(tabs)/campus');
    expect(warm('/map')).toBe('/(tabs)/campus');
    expect(pending.mapPlace).not.toHaveBeenCalled();
  });

  it('keeps /map/hssc off the map interception', () => {
    expect(warm('/map/hssc')).toBe('/map/hssc');
    expect(pending.mapPlace).not.toHaveBeenCalled();
  });

  it('passes a campaign tag to the log and nowhere else', () => {
    const route = warm('/home?src=poster_a');

    expect(route).toBe('/(tabs)/home');
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'static',
      via: 'deeplink',
      item_id: '/home',
      src: 'poster_a',
    });
  });


  it('strips the shared-link prefix from a mini-app link too', () => {
    const route = warm('/p/m/hssc');

    expect(route).toBe('/(tabs)/home');
    expect(pending.miniApp).toHaveBeenCalledWith({ id: 'hssc' });
  });

  it.each([
    ['/m/', '/m/'],
    ['/m/Bad Slug!', '/m/Bad%20Slug!'],
  ])('logs the malformed mini-app path %s as blocked and sends it home', (path, logged) => {
    expect(warm(path)).toBe('/(tabs)/home');
    expect(pending.miniApp).not.toHaveBeenCalled();
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'blocked',
      via: 'deeplink',
      item_id: logged,
      src: undefined,
    });
  });

  it('sends a link home when handling it throws', () => {
    pending.track.mockImplementationOnce(() => {
      throw new Error('sink down');
    });

    expect(warm('/search')).toBe('/(tabs)/home');
  });
});

describe.each(['native-tabs', 'shared-map'] as const)('a transit line link under the %s shell', (shell) => {
  beforeEach(() => {
    vi.doMock('@/bootstrap/shell.service', () => ({ SHELL: shell }));
  });

  it('intercepts /transit?line= and leaves the line for the transit tab', () => {
    const route = warm('/transit?line=jongro07');

    expect(route).toBe('/(tabs)/transit');
    expect(pending.transitLine).toHaveBeenCalledWith({ kind: 'line', groupId: 'jongro07', source: 'deeplink' });
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'transit_line',
      via: 'deeplink',
      item_id: 'jongro07',
      src: undefined,
    });
  });

  it('strips the shared-link prefix from a line link, cold and warm', () => {
    expect(cold('skkuverse:///p/transit?line=hssc')).toBe('/(tabs)/transit');
    expect(warm('/p/transit?line=hssc')).toBe('/(tabs)/transit');
    expect(pending.transitLine).toHaveBeenCalledTimes(2);
    expect(pending.transitLine).toHaveBeenLastCalledWith({ kind: 'line', groupId: 'hssc', source: 'deeplink' });
  });

  it.each(['/transit?line=', '/transit?line=Bad%20Line', '/transit?line=jongro07/extra', '/transit?line=-hssc'])(
    'opens the transit tab with no line for %s',
    (path) => {
      expect(warm(path)).toBe('/(tabs)/transit');
      expect(pending.transitLine).not.toHaveBeenCalled();
      expect(pending.track).toHaveBeenLastCalledWith('link_open', {
        kind: 'static',
        via: 'deeplink',
        item_id: '/transit',
        src: undefined,
      });
    },
  );

  it('keeps a plain /transit a static tab link', () => {
    expect(warm('/transit')).toBe('/(tabs)/transit');
    expect(pending.transitLine).not.toHaveBeenCalled();
  });
});

describe.each(['native-tabs', 'shared-map'] as const)('a map chip link under the %s shell', (shell) => {
  beforeEach(() => {
    vi.doMock('@/bootstrap/shell.service', () => ({ SHELL: shell }));
  });

  it('leaves the chip for the map tab and opens the campus tab', () => {
    const route = warm('/map?chip=eskara_food');

    expect(route).toBe('/(tabs)/campus');
    expect(pending.mapChip).toHaveBeenCalledWith({ chipId: 'eskara_food', source: 'deeplink' });
    expect(pending.mapPlace).not.toHaveBeenCalled();
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'map_place',
      via: 'deeplink',
      item_id: 'chip:eskara_food',
      src: undefined,
    });
  });

  it('leaves the chip before the place, so the place opens over the chip', () => {
    const route = cold('skkuverse://map?place=event:booth-1&chip=eskara-food');

    expect(route).toBe('/(tabs)/campus');
    expect(pending.mapChip).toHaveBeenCalledWith({ chipId: 'eskara-food', source: 'deeplink' });
    expect(pending.mapPlace).toHaveBeenCalledWith({ kind: 'event', placeId: 'booth-1', tab: 'map' });
    expect(pending.mapChip.mock.invocationCallOrder[0]).toBeLessThan(pending.mapPlace.mock.invocationCallOrder[0] ?? 0);
    expect(pending.track).toHaveBeenLastCalledWith('link_open', {
      kind: 'map_place',
      via: 'deeplink',
      item_id: 'event:booth-1',
      src: undefined,
    });
  });

  it.each(['/map?chip=', '/map?chip=Bad%20Chip', '/map?chip=-food', '/map?chip=UPPER'])(
    'ignores the malformed chip in %s and still opens the campus tab',
    (path) => {
      expect(warm(path)).toBe('/(tabs)/campus');
      expect(pending.mapChip).not.toHaveBeenCalled();
    },
  );

  it('keeps the place of a link whose chip is malformed', () => {
    warm('/map?place=skku_building:2&chip=Bad%20Chip');

    expect(pending.mapPlace).toHaveBeenCalledWith({ kind: 'skku_building', placeId: '2', tab: 'map' });
    expect(pending.mapChip).not.toHaveBeenCalled();
  });
});

describe('app/+native-intent', () => {
  it('re-exports the redirect Expo Router reads, so the whitelist applies to every link', () => {
    expect(routeRedirect).toBe(redirectSystemPath);
  });
});
