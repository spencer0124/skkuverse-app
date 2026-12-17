/**
 * What leaves the phone across launches: each system report once, under the
 * release it covers, within GA4's and Crashlytics' limits, and nothing at all
 * from a binary without the native module. The doubles are the Firebase SDKs,
 * the native module, the running release and the phone's storage.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fixtures from './__fixtures__/metrickit.json';

type Listener = (report: { kind: string; from: number; to: number; json: string }) => void;

const phone = vi.hoisted(() => {
  const storage = new Map<string, string>();
  return {
    storage,
    hasModule: true,
    listeners: [] as ((report: { kind: string; from: number; to: number; json: string }) => void)[],
    release: { ota_id: 'bundle-a', app_channel: 'production' },
    logEvent: vi.fn((_analytics: unknown, _name: string, _params: Record<string, unknown>) => Promise.resolve()),
    recordError: vi.fn((_crashlytics: unknown, _error: Error, _name?: string) => {}),
    requireOptionalNativeModule: vi.fn((): unknown => null),
  };
});

vi.mock('expo', () => ({ requireOptionalNativeModule: phone.requireOptionalNativeModule }));
vi.mock('expo-application', () => ({
  nativeApplicationVersion: '3.6.3',
  getIosIdForVendorAsync: () => Promise.resolve('this-phone'),
}));
vi.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: null }) }));
vi.mock('./ota', () => ({ releaseContext: () => phone.release }));
vi.mock('react-native-mmkv', () => ({
  createMMKV: ({ id }: { id: string }) => ({
    getString: (key: string) => phone.storage.get(`${id}/${key}`),
    set: (key: string, value: string) => void phone.storage.set(`${id}/${key}`, value),
    remove: (key: string) => phone.storage.delete(`${id}/${key}`),
  }),
}));
vi.mock('@react-native-firebase/analytics', () => ({ getAnalytics: () => ({}), logEvent: phone.logEvent }));
vi.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: () => ({}),
  log: vi.fn(),
  recordError: phone.recordError,
}));

const day = (date: string) => ({ from: Date.parse(`2026-12-${date}T00:00Z`), to: Date.parse(`2026-12-${date}T23:59Z`) });
const daily = (date: string) => ({ kind: 'MXMetricPayload', ...day(date), json: JSON.stringify(fixtures.daily) });
const hang = (date: string) => ({ kind: 'MXDiagnosticPayload', ...day(date), json: JSON.stringify(fixtures.hang) });

const deliver = (...reports: Parameters<Listener>[0][]) =>
  reports.forEach((report) => phone.listeners.forEach((listener) => listener(report)));

const sent = (event: string) => phone.logEvent.mock.calls.filter(([, name]) => name === event).map(([, , params]) => params);

async function launch(at: string, { splashLifts = true } = {}) {
  vi.setSystemTime(`2026-12-${at}`);
  vi.resetModules();
  phone.listeners = [];
  const { startDiagnostics } = await import('./diagnostics');
  const { useLaunchStore } = await import('@skkuverse/shared');
  startDiagnostics(phone.release);
  if (!splashLifts) return;
  useLaunchStore.getState().setSplashUp(false);
  vi.runAllTimers();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  phone.storage.clear();
  phone.release = { ota_id: 'bundle-a', app_channel: 'production' };
  phone.logEvent.mockClear();
  phone.recordError.mockClear();
  phone.requireOptionalNativeModule.mockReset().mockReturnValue({
    addListener: (_event: string, listener: Listener) => phone.listeners.push(listener),
    getAppImages: () => [{ name: 'app', uuid: '0F0F0F0F-1111-3222-8333-444444444444' }],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('iOS system reports', () => {
  it('sends a day under the bundle that ran it', async () => {
    // Arrange
    await launch('09T08:00Z');

    // Act
    deliver(daily('10'));

    // Assert
    expect(sent('exit_report')).toEqual([
      expect.objectContaining({ ota_id: 'bundle-a', app_version: '3.6.3', bg_memory_pressure: 3, window_start: day('10').from }),
    ]);
  });

  it('asks the system for nothing until the splash has lifted', async () => {
    // Act
    await launch('09T08:00Z', { splashLifts: false });

    // Assert
    expect(phone.requireOptionalNativeModule).not.toHaveBeenCalled();
  });

  it('sends a window once, however often the system hands it over and across restarts', async () => {
    // Arrange
    await launch('09T08:00Z');
    deliver(daily('10'), daily('10'), hang('10'));

    // Act
    await launch('11T08:00Z');
    deliver(daily('10'), hang('10'), daily('11'));

    // Assert
    expect(sent('exit_report').map((params) => params.window_start)).toEqual([day('10').from, day('11').from]);
    expect(sent('hang_report')).toHaveLength(1);
    expect(phone.recordError).toHaveBeenCalledTimes(1);
  });

  it('marks a window that spans an update as mixed, even when the new bundle never reached a screen', async () => {
    // Arrange
    await launch('09T08:00Z');
    phone.release = { ota_id: 'bundle-b', app_channel: 'production' };
    await launch('10T12:00Z', { splashLifts: false });
    phone.release = { ota_id: 'bundle-a', app_channel: 'production' };
    await launch('10T12:01Z');

    // Act
    deliver(daily('10'));

    // Assert
    expect(sent('exit_report')).toEqual([
      expect.objectContaining({ ota_id: 'mixed', app_channel: 'production', app_version: '3.6.3' }),
    ]);
  });

  it('stays inside the limits of one GA4 event', async () => {
    // Arrange
    await launch('09T08:00Z');

    // Act
    deliver(daily('10'), hang('10'));

    // Assert
    const { MAX_PARAMS, MAX_VALUE_LENGTH } = await import('./analytics.rules');
    for (const params of [...sent('exit_report'), ...sent('hang_report')]) {
      expect(Object.keys(params).length).toBeLessThanOrEqual(MAX_PARAMS);
      expect(Object.values(params).every((value) => String(value).length < MAX_VALUE_LENGTH)).toBe(true);
    }
    expect(sent('exit_report')[0]).toHaveProperty('suspended_memory_mb');
  });

  it('leaves room in Crashlytics for real errors when hangs pile up', async () => {
    // Arrange
    await launch('01T08:00Z');

    // Act
    deliver(...['02', '03', '04', '05', '06'].map(hang));

    // Assert
    expect(sent('hang_report')).toHaveLength(5);
    expect(phone.recordError).toHaveBeenCalledTimes(3);
  });

  it('caps what one run sends', async () => {
    // Arrange
    await launch('01T08:00Z');
    const month = Array.from({ length: 28 }, (_, n) => daily(String(n + 2).padStart(2, '0')));

    // Act
    deliver(...month);

    // Assert
    expect(sent('exit_report')).toHaveLength(20);
  });

  it('reports a payload it cannot read and goes on with the next', async () => {
    // Arrange
    await launch('09T08:00Z');

    // Act
    deliver({ ...daily('10'), json: '{' }, daily('11'));

    // Assert
    expect(phone.recordError.mock.calls.map(([, , name]) => name)).toEqual(['diagnostics/system-reports']);
    expect(sent('exit_report')).toHaveLength(1);
  });
});

describe('a binary without the native module', () => {
  it('starts, sends nothing and reports no error', async () => {
    // Arrange
    phone.requireOptionalNativeModule.mockReturnValue(null);

    // Act
    await launch('09T08:00Z');

    // Assert
    expect(phone.requireOptionalNativeModule).toHaveBeenCalledWith('SkkuverseDiagnostics');
    expect(phone.logEvent).not.toHaveBeenCalled();
    expect(phone.recordError).not.toHaveBeenCalled();
  });
});
