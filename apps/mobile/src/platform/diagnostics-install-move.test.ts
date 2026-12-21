import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type User = { isAnonymous: boolean } | null;

const phone = vi.hoisted(() => {
  const storage = new Map<string, string>();
  return {
    storage,
    platform: { OS: 'ios' as 'ios' | 'android' },
    user: null as { isAnonymous: boolean } | null,
    iosVendorId: 'phone-a' as string | null,
    androidId: 'phone-a',
    getIosIdForVendorAsync: vi.fn(),
    logEvent: vi.fn((_analytics: unknown, _name: string, _params: Record<string, unknown>) => Promise.resolve()),
    recordError: vi.fn((_crashlytics: unknown, _error: Error, _name?: string) => {}),
  };
});

vi.mock('react-native', () => ({
  Platform: phone.platform,
  AppState: { currentState: 'active', addEventListener: () => ({ remove: () => {} }) },
}));
vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
vi.mock('expo-application', () => ({
  nativeApplicationVersion: '3.6.3',
  getIosIdForVendorAsync: phone.getIosIdForVendorAsync,
  getAndroidId: () => phone.androidId,
}));
vi.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: phone.user }) }));
vi.mock('./ota', () => ({ releaseContext: () => ({}) }));
vi.mock('react-native-mmkv', () => ({
  createMMKV: ({ id }: { id: string }) => ({
    getString: (key: string) => phone.storage.get(`${id}/${key}`),
    set: (key: string, value: string) => void phone.storage.set(`${id}/${key}`, value),
    remove: (key: string) => phone.storage.delete(`${id}/${key}`),
    contains: (key: string) => phone.storage.has(`${id}/${key}`),
  }),
}));
vi.mock('@react-native-firebase/analytics', () => ({ getAnalytics: () => ({}), logEvent: phone.logEvent }));
vi.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: () => ({}),
  log: vi.fn(),
  recordError: phone.recordError,
}));

// The graph's first load is slow; paying it at collection keeps it out of every test's timeout.
await import('./diagnostics');

const sent = () =>
  phone.logEvent.mock.calls.filter(([, name]) => name === 'install_moved').map(([, , params]) => params);

interface Launch {
  user?: User;
  onboarded?: boolean;
  hadDeviceId?: boolean;
  beforeSplash?: () => void;
  splashLifts?: boolean;
}

async function launch({ user = null, onboarded = true, hadDeviceId = true, beforeSplash, splashLifts = true }: Launch = {}) {
  vi.resetModules();
  phone.user = user;
  const { startDiagnostics } = await import('./diagnostics');
  const shared = await import('@skkuverse/shared');
  shared.useSettingsStore.setState({ onboardingCompleted: onboarded });
  shared.useNotificationStore.setState({ deviceId: hadDeviceId ? 'device-1' : null });
  startDiagnostics({ ota_id: 'bundle-a', app_channel: 'production' });
  beforeSplash?.();
  if (!splashLifts) return;
  shared.useLaunchStore.getState().setSplashUp(false);
  await vi.runAllTimersAsync();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  phone.storage.clear();
  phone.platform.OS = 'ios';
  phone.iosVendorId = 'phone-a';
  phone.androidId = 'phone-a';
  phone.getIosIdForVendorAsync.mockReset().mockImplementation(() => Promise.resolve(phone.iosVendorId));
  phone.logEvent.mockClear();
  phone.recordError.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a move of the install', () => {
  it('is not reported on the first launch, which only learns the identifier', async () => {
    await launch();

    expect(sent()).toEqual([]);
  });

  it('is not reported while the data stays on the phone that wrote it', async () => {
    await launch();
    await launch();
    await launch();

    expect(sent()).toEqual([]);
  });

  it('is reported once, however many times the app launches on the new phone', async () => {
    await launch();
    phone.iosVendorId = 'phone-b';

    await launch();
    await launch();

    expect(sent()).toEqual([{ auth_state: 'signed_out', onboarded: 'true', had_device_id: 'true' }]);
  });

  it('is reported again when the data moves on to a third phone', async () => {
    await launch();
    phone.iosVendorId = 'phone-b';
    await launch();

    phone.iosVendorId = 'phone-c';
    await launch();

    expect(sent()).toHaveLength(2);
  });

  it.each<[string, Launch, Record<string, string>]>([
    ['signed in with Google', { user: { isAnonymous: false } }, { auth_state: 'google', onboarded: 'true', had_device_id: 'true' }],
    ['an anonymous user', { user: { isAnonymous: true } }, { auth_state: 'anon', onboarded: 'true', had_device_id: 'true' }],
    [
      'no sign-in, onboarding open and no device id',
      { onboarded: false, hadDeviceId: false },
      { auth_state: 'signed_out', onboarded: 'false', had_device_id: 'false' },
    ],
  ])('carries the state it arrived in: %s', async (_case, arrival, expected) => {
    await launch();
    phone.iosVendorId = 'phone-b';

    await launch(arrival);

    expect(sent()).toEqual([expected]);
  });

  it('carries the state before the launch signs anyone in, not the one after', async () => {
    await launch();
    phone.iosVendorId = 'phone-b';

    await launch({
      beforeSplash: () => {
        phone.user = { isAnonymous: true };
      },
    });

    expect(sent()).toEqual([{ auth_state: 'signed_out', onboarded: 'true', had_device_id: 'true' }]);
  });

  it('asks the OS only after the splash has lifted', async () => {
    await launch({ splashLifts: false });
    const beforeSplash = phone.getIosIdForVendorAsync.mock.calls.length;
    const { useLaunchStore } = await import('@skkuverse/shared');
    useLaunchStore.getState().setSplashUp(false);
    await vi.runAllTimersAsync();

    expect(beforeSplash).toBe(0);
    expect(phone.getIosIdForVendorAsync).toHaveBeenCalledTimes(1);
  });

  it('keeps the identifier it had while the OS cannot give one, and asks again', async () => {
    await launch();
    phone.iosVendorId = null;

    await launch();
    const whileUnavailable = sent();
    phone.iosVendorId = 'phone-b';
    await launch();

    expect(whileUnavailable).toEqual([]);
    expect(sent()).toHaveLength(1);
  });

  it('learns the identifier on the launch after an unavailable first one', async () => {
    phone.iosVendorId = null;
    await launch();
    phone.iosVendorId = 'phone-a';

    await launch();
    await launch();

    expect(sent()).toEqual([]);
  });

  it('reads the Android id on Android, where an empty one is no identifier', async () => {
    phone.platform.OS = 'android';
    await launch();
    phone.androidId = '';
    await launch();
    const whileEmpty = sent();
    phone.androidId = 'phone-b';

    await launch();

    expect(whileEmpty).toEqual([]);
    expect(sent()).toHaveLength(1);
    expect(phone.getIosIdForVendorAsync).not.toHaveBeenCalled();
  });

  it('never puts an identifier in the event', async () => {
    await launch();
    phone.iosVendorId = 'phone-b';

    await launch();

    expect(JSON.stringify(phone.logEvent.mock.calls)).not.toMatch(/phone-/);
  });

  it('is logged as a handled error when the OS read fails, and nothing is stored or sent', async () => {
    phone.getIosIdForVendorAsync.mockRejectedValueOnce(new Error('ERR_UNAVAILABLE'));

    await launch();
    phone.iosVendorId = 'phone-b';
    await launch();

    expect(phone.recordError).toHaveBeenCalledTimes(1);
    expect(phone.recordError.mock.calls[0]?.[1].message).toBe('ERR_UNAVAILABLE');
    expect(sent()).toEqual([]);
  });
});
