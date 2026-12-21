import { beforeEach, describe, expect, it, vi } from 'vitest';
import { navigateFromNotification, openPushedAction } from './notifications.service';

const spies = vi.hoisted(() => ({
  navigate: vi.fn(),
  dismissTo: vi.fn(),
  push: vi.fn(),
  notice: vi.fn(),
  miniApp: vi.fn(),
  action: vi.fn(),
}));

vi.mock('expo-router', () => ({
  router: { navigate: spies.navigate, dismissTo: spies.dismissTo, push: spies.push },
}));
vi.mock('@/features/map/map.service', () => ({
  pendingMapChipLink: { set: vi.fn() },
  pendingMapPlaceLink: { set: vi.fn() },
}));
vi.mock('@/features/web/web.service', () => ({
  pendingMiniAppLink: { set: spies.miniApp },
  pendingSduiAction: { set: vi.fn() },
  handleSduiAction: spies.action,
}));
vi.mock('@/features/notices/notices.service', () => ({ pendingExternalNoticeLink: { set: spies.notice } }));
vi.mock('@/platform/analytics', () => ({ track: vi.fn() }));
vi.mock('@/platform/dev-log', () => ({ devLog: vi.fn() }));
vi.mock('@/platform/notifications', () => ({ AndroidImportance: {} }));
vi.mock('react-native-mmkv', () => ({ createMMKV: () => ({ getString: vi.fn(), set: vi.fn() }) }));
vi.mock('@skkuverse/shared', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@skkuverse/shared')>()),
  getGameOrigins: () => ({}),
}));

beforeEach(() => {
  for (const spy of Object.values(spies)) spy.mockClear();
});

describe('a push that opens a tab', () => {
  it('pops back to the tabs entry for a notice, then stashes the notice for its detail', () => {
    const handled = navigateFromNotification({ type: 'notice', sourceId: 'skku-notice02', articleNo: '142897' });

    expect(handled).toBe(true);
    expect(spies.dismissTo.mock.calls).toEqual([['/(tabs)/notices']]);
    expect(spies.navigate).not.toHaveBeenCalled();
    expect(spies.push).not.toHaveBeenCalled();
    expect(spies.notice).toHaveBeenCalledWith({ sourceId: 'skku-notice02', articleNo: '142897', source: 'push' });
  });

  it('pops back to the tabs entry for a mini app, then stashes the mini app', () => {
    const handled = navigateFromNotification({ type: 'miniapp', miniAppId: 'hssc' });

    expect(handled).toBe(true);
    expect(spies.dismissTo.mock.calls).toEqual([['/(tabs)/home']]);
    expect(spies.navigate).not.toHaveBeenCalled();
    expect(spies.miniApp).toHaveBeenCalledWith({ id: 'hssc', via: 'push' });
  });

  it.each([{ chipId: 'eskara_food' }, { placeId: 'event:booth-1' }])('pops back to the tabs entry for a map push with %j', (destination) => {
    const handled = navigateFromNotification({ type: 'miniapp', miniAppId: 'eskara-2026', actionType: 'route', actionValue: '/campus', ...destination });

    expect(handled).toBe(true);
    expect(spies.dismissTo.mock.calls).toEqual([['/(tabs)/campus']]);
    expect(spies.navigate).not.toHaveBeenCalled();
  });

  it('opens no tab for a push it cannot route', () => {
    const handled = navigateFromNotification({ type: 'notice', sourceId: 'skku-notice02' });

    expect(handled).toBe(false);
    expect(spies.dismissTo).not.toHaveBeenCalled();
    expect(spies.navigate).not.toHaveBeenCalled();
  });
});

describe('a pushed action', () => {
  it.each([
    ['/home', '/(tabs)/home'],
    ['/campus', '/(tabs)/campus'],
    ['/transit', '/(tabs)/transit'],
  ])('pops back to the tabs entry for the route %s', (actionValue, tab) => {
    openPushedAction({ actionType: 'route', actionValue });

    expect(spies.dismissTo.mock.calls).toEqual([[tab]]);
    expect(spies.action).not.toHaveBeenCalled();
  });

  it.each([
    ['route', '/search'],
    ['webview', 'https://skkuverse.com/campus'],
  ] as const)('opens the %s %s over the page in front, logged as a push', (actionType, actionValue) => {
    openPushedAction({ actionType, actionValue });

    expect(spies.action.mock.calls).toEqual([[{ actionType, actionValue, source: 'push' }]]);
    expect(spies.dismissTo).not.toHaveBeenCalled();
  });
});
