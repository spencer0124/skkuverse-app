import { beforeEach, describe, expect, it, vi } from 'vitest';
import { navigateFromNotification } from './notifications.service';

const spies = vi.hoisted(() => ({ push: vi.fn(), dismissTo: vi.fn(), track: vi.fn() }));

vi.mock('expo-router', () => ({ router: { push: spies.push, dismissTo: spies.dismissTo } }));
vi.mock('@/features/map/map.service', () => ({ pendingMapChipLink: { set: vi.fn() }, pendingMapPlaceLink: { set: vi.fn() } }));
vi.mock('@/features/web/web.service', () => ({ pendingMiniAppLink: { set: vi.fn() }, pendingSduiAction: { set: vi.fn() } }));
vi.mock('@/features/notices/notices.service', () => ({ pendingExternalNoticeLink: { set: vi.fn() } }));
vi.mock('@/platform/analytics', () => ({ track: spies.track }));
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

describe('a taxi push tap', () => {
  it('opens the post scrolled to its comments and logs the post id', () => {
    expect(navigateFromNotification({ type: 'taxi_comment', postId: 'Zk3fQ9aB' })).toBe(true);
    expect(spies.push).toHaveBeenCalledWith({ pathname: '/taxi/[postId]', params: { postId: 'Zk3fQ9aB', to: 'comments' } });
    expect(spies.track).toHaveBeenCalledWith('link_open', { kind: 'taxi', via: 'push', item_id: 'Zk3fQ9aB' });
  });

  it('opens the board for a removal and logs no id', () => {
    expect(navigateFromNotification({ type: 'taxi_removed', postId: 'Zk3fQ9aB' })).toBe(true);
    expect(spies.push).toHaveBeenCalledWith('/taxi');
    expect(spies.track).toHaveBeenCalledWith('link_open', { kind: 'taxi', via: 'push' });
  });

  it('opens nothing for a type it does not know', () => {
    expect(navigateFromNotification({ type: 'taxi_new_thing', postId: 'abc' })).toBe(false);
    expect(spies.push).not.toHaveBeenCalled();
  });
});
