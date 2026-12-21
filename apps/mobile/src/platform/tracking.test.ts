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

// The graph's first load is slow; paying it at collection keeps it out of every test's timeout.
await import('./tracking');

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
    answers('denied');
    const { settleTracking, isTrackingAnswered } = await load();

    const status = await settleTracking();

    expect(status).toBe('denied');
    expect(tracking.requestTrackingPermissionsAsync).not.toHaveBeenCalled();
    expect(analytics.syncTrackingStatus).toHaveBeenCalledWith('denied');
    expect(isTrackingAnswered()).toBe(true);
  });

  it('asks once the app has been in the foreground a moment, then reports what the OS recorded', async () => {
    answers('undetermined', 'granted');
    const { settleTracking, isTrackingAnswered } = await load();

    const pending = settleTracking();
    await vi.advanceTimersByTimeAsync(0);
    expect(tracking.requestTrackingPermissionsAsync).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    const status = await pending;

    expect(status).toBe('granted');
    expect(tracking.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(analytics.syncTrackingStatus.mock.calls).toEqual([['undetermined'], ['granted']]);
    expect(isTrackingAnswered()).toBe(true);
  });

  it('holds the question while the app is in the background', async () => {
    app.state = 'background';
    answers('undetermined', 'denied');
    const { settleTracking } = await load();

    const pending = settleTracking();
    await vi.advanceTimersByTimeAsync(5000);
    expect(tracking.requestTrackingPermissionsAsync).not.toHaveBeenCalled();
    app.state = 'active';
    app.listeners.forEach((listener) => listener('active'));
    await vi.advanceTimersByTimeAsync(1000);

    expect(await pending).toBe('denied');
    expect(tracking.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('asks again on the next call when the system raised no dialog', async () => {
    answers('undetermined', 'undetermined', 'undetermined', 'granted');
    const { settleTracking, isTrackingAnswered } = await load();

    const first = settleTracking();
    await vi.advanceTimersByTimeAsync(1000);
    const firstStatus = await first;
    expect(isTrackingAnswered()).toBe(false);
    const second = settleTracking();
    await vi.advanceTimersByTimeAsync(1000);

    expect(firstStatus).toBe('undetermined');
    expect(await second).toBe('granted');
    expect(tracking.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(2);
  });

  it('shares one question between callers that ask together', async () => {
    answers('undetermined', 'granted');
    const { settleTracking } = await load();

    const both = Promise.all([settleTracking(), settleTracking()]);
    await vi.advanceTimersByTimeAsync(1000);

    expect(await both).toEqual(['granted', 'granted']);
    expect(tracking.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('answers from memory after the OS has answered', async () => {
    answers('granted');
    const { settleTracking } = await load();
    await settleTracking();

    const status = await settleTracking();

    expect(status).toBe('granted');
    expect(tracking.getTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('treats a failing request as an unanswered question, never an error', async () => {
    answers('undetermined', 'undetermined');
    tracking.requestTrackingPermissionsAsync.mockRejectedValue(new Error('native'));
    const { settleTracking } = await load();

    const pending = settleTracking();
    await vi.advanceTimersByTimeAsync(1000);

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
    answers('undetermined', 'granted');
    const { settleTracking } = await load();

    const pending = settleTracking();
    await vi.advanceTimersByTimeAsync(0);
    expect(meta.setAdvertiserTrackingEnabled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    await pending;

    expect(meta.setAdvertiserTrackingEnabled.mock.calls).toEqual([[true]]);
  });

  it('tells Meta once for a user who allowed tracking before, however often the answer is read', async () => {
    answers('granted');
    const { settleTracking } = await load();

    await settleTracking();
    await settleTracking();
    await Promise.all([settleTracking(), settleTracking()]);

    expect(meta.setAdvertiserTrackingEnabled.mock.calls).toEqual([[true]]);
  });

  it.each([
    ['allowed on iOS 17, where Meta reads the OS answer itself', '17.0', 'granted'],
    ['denied on iOS 16', '16.4', 'denied'],
  ])('leaves Meta alone when tracking is %s', async (_name, version, status) => {
    app.version = version;
    answers(status);
    const { settleTracking } = await load();

    await settleTracking();

    expect(meta.setAdvertiserTrackingEnabled).not.toHaveBeenCalled();
  });

  it('answers all the same when the Meta module is not in the binary', async () => {
    answers('granted');
    meta.setAdvertiserTrackingEnabled.mockImplementation(() => {
      throw new Error('RNGoogleMobileAdsAdapterFacebook native module is not linked.');
    });
    const { settleTracking, isTrackingAnswered } = await load();

    const status = await settleTracking();

    expect(status).toBe('granted');
    expect(isTrackingAnswered()).toBe(true);
  });
});
