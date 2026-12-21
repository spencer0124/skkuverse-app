import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { syncNotificationPermission, syncTrackingStatus } from './analytics';
import type { LogIntroStepInputs, LogOnboardingStepInputs } from './analytics.types';

const firebase = vi.hoisted(() => ({ setUserProperty: vi.fn(() => Promise.resolve()) }));

vi.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: () => ({}),
  logEvent: vi.fn(() => Promise.resolve()),
  logScreenView: vi.fn(() => Promise.resolve()),
  setAnalyticsCollectionEnabled: vi.fn(() => Promise.resolve()),
  setDefaultEventParameters: vi.fn(() => Promise.resolve()),
  setUserId: vi.fn(() => Promise.resolve()),
  setUserProperty: firebase.setUserProperty,
}));
vi.mock('@react-native-firebase/crashlytics', () => ({ getCrashlytics: () => ({}), log: vi.fn() }));
vi.mock('./ota', () => ({ releaseContext: () => ({}) }));

const notifPermCalls = () =>
  firebase.setUserProperty.mock.calls.filter((call: unknown[]) => call[1] === 'notif_perm').map((call: unknown[]) => call[2]);

describe('syncNotificationPermission', () => {
  it('sends the status it is given, once per change', async () => {
    syncNotificationPermission('authorized');
    syncNotificationPermission('authorized');
    syncNotificationPermission('denied');
    await Promise.resolve();

    expect(notifPermCalls()).toEqual(['granted', 'denied']);
  });
});

describe('syncTrackingStatus', () => {
  it('sends the `att_status` it is given, once per change', async () => {
    firebase.setUserProperty.mockClear();

    syncTrackingStatus('undetermined');
    syncTrackingStatus('undetermined');
    syncTrackingStatus('granted');
    await Promise.resolve();

    const sent = firebase.setUserProperty.mock.calls
      .filter((call: unknown[]) => call[1] === 'att_status')
      .map((call: unknown[]) => call[2]);
    expect(sent).toEqual(['undetermined', 'granted']);
  });
});

describe('step log inputs', () => {
  it('take a sign-in error detail only from the closed funnel set, and any detail elsewhere', () => {
    expectTypeOf({ step: 'login', action: 'signin_error', detail: 'play_services' } as const).toExtend<LogOnboardingStepInputs>();
    expectTypeOf({ step: 'login', action: 'signin_error', detail: 'NETWORK' } as const).toExtend<LogIntroStepInputs>();
    expectTypeOf({ step: 'login', action: 'signin_error', detail: 'oops' } as const).not.toExtend<LogOnboardingStepInputs>();
    expectTypeOf({ step: 'login', action: 'signin_error' } as const).not.toExtend<LogIntroStepInputs>();
    expectTypeOf({ step: 'primary_dept', action: 'select_primary_dept', detail: 'any-dept-id' } as const).toExtend<LogOnboardingStepInputs>();
  });
});
