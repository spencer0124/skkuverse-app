/**
 * `settleTracking` asks the iOS App Tracking Transparency question once the app is in the foreground,
 * and trusts the OS's own answer afterwards. Only the Expo module, the app state and the analytics
 * property are doubles.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const tracking = vi.hoisted(() => ({
  getTrackingPermissionsAsync: vi.fn(),
  requestTrackingPermissionsAsync: vi.fn(),
}));
vi.mock('expo-tracking-transparency', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
  ...tracking,
}));

const app = vi.hoisted(() => ({
  state: 'active' as string,
  version: '16.4',
  listeners: new Set<(state: string) => void>(),
}));
vi.mock('react-native', () => ({
  Platform: {
    OS: 'ios',
    get Version() {
      return app.version;
    },
  },
  AppState: {
    get currentState() {
      return app.state;
    },
    addEventListener: (_event: string, listener: (state: string) => void) => {
      app.listeners.add(listener);
      return { remove: () => app.listeners.delete(listener) };
    },
  },
}));

const analytics = vi.hoisted(() => ({ syncTrackingStatus: vi.fn() }));
vi.mock('./analytics', () => analytics);

const meta = vi.hoisted(() => ({ setAdvertiserTrackingEnabled: vi.fn() }));
vi.mock('@react-native-google-mobile-ads/facebook', () => meta);

const answers = (...statuses: string[]) => {
  for (const status of statuses) tracking.getTrackingPermissionsAsync.mockResolvedValueOnce({ status });
};

async function load() {
  vi.resetModules();
  return import('./tracking');
}

describe('settleTracking', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    app.state = 'active';
    app.version = '16.4';
    app.listeners.clear();
    tracking.requestTrackingPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
  });
  afterEach(() => vi.useRealTimers());

  it('never asks a user who has already answered, and reports the answer', async () => {
    // Arrange
    answers('denied');
    const { settleTracking, isTrackingAnswered } = await load();

    // Act
    const status = await settleTracking();

    // Assert
    expect(status).toBe('denied');
    expect(tracking.requestTrackingPermissionsAsync).not.toHaveBeenCalled();
    expect(analytics.syncTrackingStatus).toHaveBeenCalledWith('denied');
    expect(isTrackingAnswered()).toBe(true);
  });

  it('asks once the app has been in the foreground a moment, then reports what the OS recorded', async () => {
    // Arrange
    answers('undetermined', 'granted');
    const { settleTracking, isTrackingAnswered } = await load();

    // Act
    const pending = settleTracking();
    await vi.advanceTimersByTimeAsync(0);
    expect(tracking.requestTrackingPermissionsAsync).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    const status = await pending;

    // Assert
    expect(status).toBe('granted');
    expect(tracking.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(analytics.syncTrackingStatus.mock.calls).toEqual([['undetermined'], ['granted']]);
    expect(isTrackingAnswered()).toBe(true);
  });

  it('holds the question while the app is in the background', async () => {
    // Arrange
    app.state = 'background';
    answers('undetermined', 'denied');
    const { settleTracking } = await load();

    // Act
    const pending = settleTracking();
    await vi.advanceTimersByTimeAsync(5000);
    expect(tracking.requestTrackingPermissionsAsync).not.toHaveBeenCalled();
    app.state = 'active';
    app.listeners.forEach((listener) => listener('active'));
    await vi.advanceTimersByTimeAsync(1000);

    // Assert
    expect(await pending).toBe('denied');
    expect(tracking.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('asks again on the next call when the system raised no dialog', async () => {
    // Arrange
    answers('undetermined', 'undetermined', 'undetermined', 'granted');
    const { settleTracking, isTrackingAnswered } = await load();

    // Act
    const first = settleTracking();
    await vi.advanceTimersByTimeAsync(1000);
    const firstStatus = await first;
    expect(isTrackingAnswered()).toBe(false);
    const second = settleTracking();
    await vi.advanceTimersByTimeAsync(1000);

    // Assert
    expect(firstStatus).toBe('undetermined');
    expect(await second).toBe('granted');
    expect(tracking.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(2);
  });

  it('shares one question between callers that ask together', async () => {
    // Arrange
    answers('undetermined', 'granted');
    const { settleTracking } = await load();

    // Act
    const both = Promise.all([settleTracking(), settleTracking()]);
    await vi.advanceTimersByTimeAsync(1000);

    // Assert
    expect(await both).toEqual(['granted', 'granted']);
    expect(tracking.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('answers from memory after the OS has answered', async () => {
    // Arrange
    answers('granted');
    const { settleTracking } = await load();
    await settleTracking();

    // Act
    const status = await settleTracking();

    // Assert
    expect(status).toBe('granted');
    expect(tracking.getTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('treats a failing request as an unanswered question, never an error', async () => {
    // Arrange
    answers('undetermined', 'undetermined');
    tracking.requestTrackingPermissionsAsync.mockRejectedValue(new Error('native'));
    const { settleTracking } = await load();

    // Act
    const pending = settleTracking();
    await vi.advanceTimersByTimeAsync(1000);

    // Assert
    expect(await pending).toBe('undetermined');
  });
});

describe('settleTracking and the Meta advertiser-tracking flag', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    app.state = 'active';
    app.version = '16.4';
    app.listeners.clear();
    tracking.requestTrackingPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
  });
  afterEach(() => vi.useRealTimers());

  it('tells Meta tracking is allowed once the user allows it on iOS 16', async () => {
    // Arrange
    answers('undetermined', 'granted');
    const { settleTracking } = await load();

    // Act
    const pending = settleTracking();
    await vi.advanceTimersByTimeAsync(0);
    expect(meta.setAdvertiserTrackingEnabled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    await pending;

    // Assert
    expect(meta.setAdvertiserTrackingEnabled.mock.calls).toEqual([[true]]);
  });

  it('tells Meta once for a user who allowed tracking before, however often the answer is read', async () => {
    // Arrange
    answers('granted');
    const { settleTracking } = await load();

    // Act
    await settleTracking();
    await settleTracking();
    await Promise.all([settleTracking(), settleTracking()]);

    // Assert
    expect(meta.setAdvertiserTrackingEnabled.mock.calls).toEqual([[true]]);
  });

  it.each([
    ['allowed on iOS 17, where Meta reads the OS answer itself', '17.0', 'granted'],
    ['denied on iOS 16', '16.4', 'denied'],
  ])('leaves Meta alone when tracking is %s', async (_name, version, status) => {
    // Arrange
    app.version = version;
    answers(status);
    const { settleTracking } = await load();

    // Act
    await settleTracking();

    // Assert
    expect(meta.setAdvertiserTrackingEnabled).not.toHaveBeenCalled();
  });

  it('answers all the same when the Meta module is not in the binary', async () => {
    // Arrange
    answers('granted');
    meta.setAdvertiserTrackingEnabled.mockImplementation(() => {
      throw new Error('RNGoogleMobileAdsAdapterFacebook native module is not linked.');
    });
    const { settleTracking, isTrackingAnswered } = await load();

    // Act
    const status = await settleTracking();

    // Assert
    expect(status).toBe('granted');
    expect(isTrackingAnswered()).toBe(true);
  });
});
