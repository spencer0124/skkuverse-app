import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import { logPushSub, requireNotificationSession, setMiniAppSubscribed } from './notifications.service';
import { scheduleReplicaHeal } from './replica-heal/replica-heal.service';
import { writeMiniAppSubscription } from './useMiniAppPush';

vi.mock('expo-router/react-navigation', () => ({ useFocusEffect: vi.fn() }));
vi.mock('./useEnableNotificationsFlow', () => ({
  registerCurrentDeviceForNotifications: vi.fn(),
  useEnableNotificationsFlow: vi.fn(),
}));
vi.mock('./replica-heal/replica-heal.service', () => ({ scheduleReplicaHeal: vi.fn() }));
vi.mock('./notifications.service', () => ({
  errorCode: vi.fn(() => 'code'),
  logPushSub: vi.fn(),
  requireNotificationSession: vi.fn(),
  retryForCurrentUid: vi.fn(),
  setMiniAppSubscribed: vi.fn(),
}));
vi.mock('@/platform/messaging', () => ({ checkPermission: vi.fn() }));
vi.mock('@/platform/crashlytics', () => ({ logHandledError: vi.fn() }));

const MINI_APP = 'eskara-2026';

beforeEach(() => {
  vi.mocked(requireNotificationSession).mockReset().mockReturnValue({ uid: 'u1' });
  vi.mocked(setMiniAppSubscribed).mockReset().mockResolvedValue(undefined);
  vi.mocked(logPushSub).mockClear();
  vi.mocked(logHandledError).mockClear();
  vi.mocked(scheduleReplicaHeal).mockClear();
  useSettingsStore.setState({ miniAppOptIns: [], pendingMiniAppOptIns: [] });
});

describe('writeMiniAppSubscription', () => {
  it('settles ok once the write is acknowledged, clearing the pending flag and scheduling the heal', async () => {
    const outcome = await writeMiniAppSubscription(MINI_APP, true, 'toggle');

    expect(outcome).toStrictEqual({ ok: true });
    expect(useSettingsStore.getState().miniAppOptIns).toStrictEqual([MINI_APP]);
    expect(useSettingsStore.getState().pendingMiniAppOptIns).toStrictEqual([]);
    expect(scheduleReplicaHeal).toHaveBeenCalledTimes(1);
  });

  it('records the choice and the pending flag at once, before the write settles', () => {
    vi.mocked(setMiniAppSubscribed).mockReturnValue(new Promise(() => undefined));

    void writeMiniAppSubscription(MINI_APP, true, 'toggle');

    expect(useSettingsStore.getState().miniAppOptIns).toStrictEqual([MINI_APP]);
    expect(useSettingsStore.getState().pendingMiniAppOptIns).toStrictEqual([MINI_APP]);
  });

  it('turning off settles ok without scheduling the heal', async () => {
    const outcome = await writeMiniAppSubscription(MINI_APP, false, 'toggle');

    expect(outcome).toStrictEqual({ ok: true });
    expect(scheduleReplicaHeal).not.toHaveBeenCalled();
  });

  it('settles with the blocked session and writes nothing when there is no session', async () => {
    const blocked = { reason: 'connecting', messageKey: 'auth.sessionConnecting' } as const;
    vi.mocked(requireNotificationSession).mockReturnValue(blocked);

    const outcome = await writeMiniAppSubscription(MINI_APP, true, 'toggle');

    expect(outcome).toStrictEqual({ ok: false, blocked });
    expect(setMiniAppSubscribed).not.toHaveBeenCalled();
    expect(logPushSub).toHaveBeenCalledWith(expect.objectContaining({ result: 'fail', error: 'no_uid' }));
  });

  it('settles not ok, never rejects, when the write fails', async () => {
    const err = new Error('offline');
    vi.mocked(setMiniAppSubscribed).mockRejectedValue(err);

    const outcome = await writeMiniAppSubscription(MINI_APP, true, 'toggle');

    expect(outcome).toStrictEqual({ ok: false });
    expect(logHandledError).toHaveBeenCalledWith('miniapp-push/on', err);
    expect(scheduleReplicaHeal).not.toHaveBeenCalled();
  });
});
