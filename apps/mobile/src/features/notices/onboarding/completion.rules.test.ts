import { describe, expect, test } from 'vitest';
import { decideOnboardingCompletion } from './completion.rules';

describe('decideOnboardingCompletion', () => {
  test('accepted notifications + uid → finalize', () => {
    expect(decideOnboardingCompletion({ uid: 'u1', notificationsAccepted: true })).toBe('finalize');
  });

  test('declined notifications + uid → seed-declined', () => {
    expect(decideOnboardingCompletion({ uid: 'u1', notificationsAccepted: false })).toBe('seed-declined');
  });

  test('null notificationsAccepted + uid → seed-declined (only true means accepted)', () => {
    expect(decideOnboardingCompletion({ uid: 'u1', notificationsAccepted: null })).toBe('seed-declined');
  });

  test('no uid → abort-no-uid (never mint a ghost)', () => {
    expect(decideOnboardingCompletion({ uid: null, notificationsAccepted: true })).toBe('abort-no-uid');
    expect(decideOnboardingCompletion({ uid: '', notificationsAccepted: false })).toBe('abort-no-uid');
    expect(decideOnboardingCompletion({ uid: undefined, notificationsAccepted: null })).toBe('abort-no-uid');
  });

  test('uid presence dominates the notification choice', () => {
    for (const accepted of [true, false, null]) {
      expect(decideOnboardingCompletion({ uid: null, notificationsAccepted: accepted })).toBe('abort-no-uid');
    }
  });
});
