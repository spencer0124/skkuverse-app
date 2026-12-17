/**
 * The install source is asked for once per install, on Android alone, and again
 * only when Google Play did not answer.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { logInstallSource } from './analytics-install';

const play = vi.hoisted(() => ({
  getInstallReferrerAsync: vi.fn(() => Promise.resolve('utm_source=google-play&utm_medium=organic')),
  logEvent: vi.fn((_analytics: unknown, _name: string, _params: Record<string, unknown>) => Promise.resolve()),
}));

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-application', () => ({ getInstallReferrerAsync: play.getInstallReferrerAsync }));
vi.mock('./ota', () => ({ releaseContext: () => ({}) }));
vi.mock('@react-native-firebase/analytics', () => ({ getAnalytics: () => ({}), logEvent: play.logEvent }));
vi.mock('@react-native-firebase/crashlytics', () => ({ getCrashlytics: () => ({}), log: vi.fn() }));

const sent = () => play.logEvent.mock.calls.map(([, name, params]) => [name, params]);

beforeEach(() => {
  createMMKV({ id: 'install-source' }).clearAll();
  play.getInstallReferrerAsync.mockClear();
  play.logEvent.mockClear();
  Platform.OS = 'android';
});

describe('logInstallSource', () => {
  it('sends the campaign once, however many times the app launches', async () => {
    // Act
    await logInstallSource();
    await logInstallSource();

    // Assert
    expect(sent()).toEqual([
      ['install_source', { utm_source: 'google-play', utm_medium: 'organic', first_launch: 'false' }],
    ]);
    expect(play.getInstallReferrerAsync).toHaveBeenCalledTimes(1);
  });

  it('asks again on the next launch when Google Play did not answer', async () => {
    // Arrange
    play.getInstallReferrerAsync.mockRejectedValueOnce(new Error('ERR_APPLICATION_INSTALL_REFERRER'));

    // Act
    await logInstallSource();
    const afterTheFailure = sent();
    await logInstallSource();

    // Assert
    expect(afterTheFailure).toEqual([]);
    expect(sent()).toHaveLength(1);
  });

  it('asks nothing on iOS, which has no install referrer', async () => {
    // Arrange
    Platform.OS = 'ios';

    // Act
    await logInstallSource();

    // Assert
    expect(play.getInstallReferrerAsync).not.toHaveBeenCalled();
    expect(sent()).toEqual([]);
  });
});
