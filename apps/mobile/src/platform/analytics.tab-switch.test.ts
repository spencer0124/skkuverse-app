import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentTabVisit, logNativeTabSwitch, logSharedMapTabSwitch, markTabSwitch } from './analytics';

const firebase = vi.hoisted(() => ({ logEvent: vi.fn() }));

vi.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: () => ({}),
  logEvent: firebase.logEvent,
  logScreenView: vi.fn(() => Promise.resolve()),
  setAnalyticsCollectionEnabled: vi.fn(() => Promise.resolve()),
  setDefaultEventParameters: vi.fn(() => Promise.resolve()),
  setUserId: vi.fn(() => Promise.resolve()),
  setUserProperty: vi.fn(() => Promise.resolve()),
}));
vi.mock('@react-native-firebase/crashlytics', () => ({ getCrashlytics: () => ({}), log: vi.fn() }));
vi.mock('./ota', () => ({ releaseContext: () => ({}) }));

const sentRows = () =>
  firebase.logEvent.mock.calls.filter((call: unknown[]) => call[1] === 'tab_switch').map((call: unknown[]) => call[2]);

beforeEach(() => {
  firebase.logEvent.mockClear();
});

describe('tab switches each shell logs', () => {
  it('the shared-map shell carries the cause the app marked just before it switched', () => {
    markTabSwitch('transit', 'chip');
    logSharedMapTabSwitch('transit');

    expect(sentRows()).toEqual([{ tab_name: 'transit', cause: 'chip' }]);
  });

  it('the native-tabs shell sends the bare row, and the mark it skipped does not leak into the next switch', () => {
    markTabSwitch('home', 'promo');
    logNativeTabSwitch('home');
    logSharedMapTabSwitch('campus');

    expect(sentRows()).toEqual([{ tab_name: 'home' }, { tab_name: 'campus' }]);
  });

  it('a switch to the tab already shown is not a switch, whichever shell reports it', () => {
    logSharedMapTabSwitch('notices');
    const visit = currentTabVisit();
    logSharedMapTabSwitch('notices');
    logNativeTabSwitch('notices');

    expect(sentRows()).toEqual([{ tab_name: 'notices' }]);
    expect(currentTabVisit()).toBe(visit);
  });
});
