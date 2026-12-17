/**
 * A slow API call reaches GA4 with its route alone, the launch's own calls
 * included, and a bad network cannot flood it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { create, type AxiosAdapter } from 'axios';

const phone = vi.hoisted(() => ({
  logEvent: vi.fn((_analytics: unknown, _name: string, _params: Record<string, unknown>) => Promise.resolve()),
  recordError: vi.fn(),
  onAppState: (_state: string): void => {},
}));

vi.mock('react-native', () => ({
  Platform: { OS: 'ios', select: (options: Record<string, unknown>) => options.ios ?? options.default },
  AppState: {
    currentState: 'active',
    addEventListener: (_event: string, listener: (state: string) => void) => {
      phone.onAppState = listener;
      return { remove: () => {} };
    },
  },
}));
vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
vi.mock('expo-application', () => ({
  nativeApplicationVersion: '3.6.2',
  getIosIdForVendorAsync: () => Promise.resolve('this-phone'),
}));
vi.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: null }) }));
vi.mock('./ota', () => ({ releaseContext: () => ({ ota_id: 'bundle-a', app_channel: 'production' }) }));
vi.mock('@react-native-firebase/analytics', () => ({ getAnalytics: () => ({}), logEvent: phone.logEvent }));
vi.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: () => ({}),
  log: vi.fn(),
  recordError: phone.recordError,
}));

const slowCalls = () => phone.logEvent.mock.calls.filter(([, name]) => name === 'slow_request').map(([, , params]) => params);

function serverTaking(ms: number) {
  const adapter: AxiosAdapter = async (config) => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    return { data: { meta: {}, data: null }, status: 200, statusText: '', headers: {}, config };
  };
  return create({ adapter });
}

async function startApp() {
  vi.resetModules();
  const { startDiagnostics } = await import('./diagnostics');
  const { safeGet, useLaunchStore } = await import('@skkuverse/shared');
  startDiagnostics({ ota_id: 'bundle-a', app_channel: 'production' });
  return {
    liftSplash: () => {
      useLaunchStore.getState().setSplashUp(false);
      vi.advanceTimersByTime(0);
    },
    get: async (path: string, ms: number, midway = () => {}) => {
      const request = safeGet(path, (envelope) => envelope.data, { client: serverTaking(ms) });
      await vi.advanceTimersByTimeAsync(ms / 2);
      midway();
      await vi.advanceTimersByTimeAsync(ms / 2);
      return request;
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T09:00:00Z') });
  phone.logEvent.mockClear();
  phone.recordError.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('slow requests', () => {
  it('sends a slow call by its route, and a quick one not at all', async () => {
    // Arrange
    const app = await startApp();
    app.liftSplash();

    // Act
    await app.get('/v2/notices/skku-main/4821?lang=ko', 3_200);
    await app.get('/games', 200);

    // Assert
    expect(slowCalls()).toEqual([{ route: '/v2/notices/:id/:id', ms: 3_200, outcome: '2xx', retries: 0 }]);
  });

  it('holds a slow call made during the launch until the splash has lifted', async () => {
    // Arrange
    const app = await startApp();
    await app.get('/app/config', 4_000);
    const duringLaunch = slowCalls();

    // Act
    app.liftSplash();

    // Assert
    expect(duringLaunch).toEqual([]);
    expect(slowCalls()).toEqual([expect.objectContaining({ route: '/app/config', ms: 4_000 })]);
  });

  it('leaves out a call the app was suspended in', async () => {
    // Arrange
    const app = await startApp();
    app.liftSplash();

    // Act
    await app.get('/games', 60_000, () => {
      phone.onAppState('background');
      phone.onAppState('active');
    });

    // Assert
    expect(slowCalls()).toEqual([]);
  });

  it('stops at ten in one run', async () => {
    // Arrange
    const app = await startApp();
    app.liftSplash();

    // Act
    for (let i = 0; i < 14; i += 1) await app.get('/games', 5_000);

    // Assert
    expect(slowCalls()).toHaveLength(10);
    expect(phone.recordError).not.toHaveBeenCalled();
  });
});
