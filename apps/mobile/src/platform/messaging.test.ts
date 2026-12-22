import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const phone = vi.hoisted(() => ({
  os: 'ios' as 'ios' | 'android',
  version: 26 as number | string,
  registered: false,
  rationale: false,
  dialogAnswer: 'denied' as string,
  osPermission: 0,
  prerelease: true,
  getToken: vi.fn(async () => 'fcm-token'),
  registerDeviceForRemoteMessages: vi.fn(),
}));

vi.mock('react-native', () => ({
  Platform: {
    get OS() {
      return phone.os;
    },
    get Version() {
      return phone.version;
    },
  },
  PermissionsAndroid: {
    PERMISSIONS: { POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS' },
    request: vi.fn(async () => phone.dialogAnswer),
  },
  TurboModuleRegistry: {
    get: () => ({ shouldShowRequestPermissionRationale: async () => phone.rationale }),
  },
}));

vi.mock('@react-native-firebase/messaging', () => ({
  AuthorizationStatus: { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2 },
  getMessaging: () => ({}),
  hasPermission: async () => phone.osPermission,
  isDeviceRegisteredForRemoteMessages: () => phone.registered,
  registerDeviceForRemoteMessages: phone.registerDeviceForRemoteMessages,
  getAPNSToken: async () => (phone.registered ? 'apns-token' : null),
  getToken: phone.getToken,
  requestPermission: async () => phone.osPermission,
  getInitialNotification: vi.fn(),
  onMessage: vi.fn(),
  onNotificationOpenedApp: vi.fn(),
  onTokenRefresh: vi.fn(),
}));

vi.mock('./handoff', () => ({ markHandoff: vi.fn() }));

vi.mock('./ota', () => ({ isPrereleaseBuild: () => phone.prerelease }));

// The graph's first load is slow; paying it at collection keeps it out of every test's timeout.
await import('./messaging');

async function load(os: 'ios' | 'android', version: number | string) {
  phone.os = os;
  phone.version = version;
  vi.resetModules();
  return import('./messaging');
}

beforeEach(() => {
  vi.useFakeTimers();
  phone.registered = false;
  phone.rationale = false;
  phone.dialogAnswer = 'denied';
  phone.osPermission = 0;
  phone.prerelease = true;
  phone.getToken.mockClear();
  phone.registerDeviceForRemoteMessages.mockReset().mockImplementation(async () => {
    phone.registered = true;
  });
});

afterEach(() => vi.useRealTimers());

describe('getDeviceToken', () => {
  it('registers an unregistered iOS device itself, since the APNs token never arrives before that', async () => {
    const { getDeviceToken } = await load('ios', 26);

    const token = getDeviceToken();
    await vi.advanceTimersByTimeAsync(6_000);

    await expect(token).resolves.toBe('fcm-token');
    expect(phone.registerDeviceForRemoteMessages).toHaveBeenCalledTimes(1);
  });

  it('registers an iOS device once, however often it is asked', async () => {
    const { getDeviceToken } = await load('ios', 26);

    await getDeviceToken();
    await getDeviceToken();

    expect(phone.registerDeviceForRemoteMessages).toHaveBeenCalledTimes(1);
  });

  it('skips the APNs registration on Android', async () => {
    const { getDeviceToken } = await load('android', 34);

    await expect(getDeviceToken()).resolves.toBe('fcm-token');
    expect(phone.registerDeviceForRemoteMessages).not.toHaveBeenCalled();
  });
});

describe('readRawDeviceToken', () => {
  it('reads the FCM token in a prerelease build', async () => {
    const { readRawDeviceToken } = await load('android', 34);

    await expect(readRawDeviceToken()).resolves.toBe('fcm-token');
  });

  it('returns null without asking FCM outside a prerelease build', async () => {
    phone.prerelease = false;
    const { readRawDeviceToken } = await load('android', 34);

    await expect(readRawDeviceToken()).resolves.toBeNull();
    expect(phone.getToken).not.toHaveBeenCalled();
  });

  it('leaves the token that device registration reads alone outside a prerelease build', async () => {
    phone.prerelease = false;
    const { getDeviceToken } = await load('android', 34);

    await expect(getDeviceToken()).resolves.toBe('fcm-token');
  });
});

describe('requestPermissionInteractive on Android 13 and later', () => {
  it('sends a user who denied once to settings without asking again', async () => {
    phone.rationale = true;
    const { requestPermissionInteractive } = await load('android', 34);

    await expect(requestPermissionInteractive()).resolves.toEqual({ status: 'denied', settingsOnly: true });
  });

  it('lets a user who just denied the dialog be asked again', async () => {
    phone.dialogAnswer = 'denied';
    const { requestPermissionInteractive } = await load('android', 34);

    await expect(requestPermissionInteractive()).resolves.toEqual({ status: 'denied', settingsOnly: false });
  });

  it('sends a user who picked never-ask-again to settings', async () => {
    phone.dialogAnswer = 'never_ask_again';
    const { requestPermissionInteractive } = await load('android', 34);

    await expect(requestPermissionInteractive()).resolves.toEqual({ status: 'denied', settingsOnly: true });
  });

  it('sends a user who granted the dialog but switched notifications off in system settings to settings', async () => {
    phone.dialogAnswer = 'granted';
    phone.osPermission = 0;
    const { requestPermissionInteractive } = await load('android', 34);

    await expect(requestPermissionInteractive()).resolves.toEqual({ status: 'denied', settingsOnly: true });
  });

  it('reports a grant', async () => {
    phone.dialogAnswer = 'granted';
    phone.osPermission = 1;
    const { requestPermissionInteractive } = await load('android', 34);

    await expect(requestPermissionInteractive()).resolves.toEqual({ status: 'authorized', settingsOnly: false });
  });
});

describe('requestPermissionInteractive where no dialog exists', () => {
  it('sends a denied Android 12 user to settings, since the OS has no runtime dialog to show', async () => {
    const { requestPermissionInteractive } = await load('android', 32);

    await expect(requestPermissionInteractive()).resolves.toEqual({ status: 'denied', settingsOnly: true });
  });

  it('never sends an iOS user to settings from here', async () => {
    const { requestPermissionInteractive } = await load('ios', 26);

    await expect(requestPermissionInteractive()).resolves.toEqual({ status: 'denied', settingsOnly: false });
  });
});
