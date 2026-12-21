import { describe, expect, test } from 'vitest';
import { decideOnboardingCompletion } from './completion.rules';

describe('decideOnboardingCompletion', () => {
  test('accepted notifications + uid → finalize', () => {
    expect(decideOnboardingCompletion({ uid: 'u1', notificationChoice: 'accepted' })).toBe('finalize');
  });

  test('declined notifications + uid → seed-declined', () => {
    expect(decideOnboardingCompletion({ uid: 'u1', notificationChoice: 'declined' })).toBe('seed-declined');
  });

  test('unanswered notification choice + uid → seed-declined (only accepted finalizes)', () => {
    expect(decideOnboardingCompletion({ uid: 'u1', notificationChoice: 'unanswered' })).toBe('seed-declined');
  });

  test('no uid → abort-no-uid (never mint a ghost)', () => {
    expect(decideOnboardingCompletion({ uid: null, notificationChoice: 'accepted' })).toBe('abort-no-uid');
    expect(decideOnboardingCompletion({ uid: '', notificationChoice: 'declined' })).toBe('abort-no-uid');
    expect(decideOnboardingCompletion({ uid: undefined, notificationChoice: 'unanswered' })).toBe('abort-no-uid');
  });

  test('uid presence dominates the notification choice', () => {
    for (const choice of ['accepted', 'declined', 'unanswered'] as const) {
      expect(decideOnboardingCompletion({ uid: null, notificationChoice: choice })).toBe('abort-no-uid');
    }
  });
});
