import { describe, expect, it } from 'vitest';
import { shouldPromptTaxiNotifications, type TaxiNotifyPromptInput } from './notify-prompt.rules';

const ready: TaxiNotifyPromptInput = { isParticipant: true, isPast: false, permission: 'denied', seen: false };

describe('shouldPromptTaxiNotifications', () => {
  it('prompts a participant of an upcoming post whose permission is off, once', () => {
    expect(shouldPromptTaxiNotifications(ready)).toBe(true);
    expect(shouldPromptTaxiNotifications({ ...ready, permission: 'notDetermined' })).toBe(true);
  });

  it('stays quiet for a visitor', () => {
    expect(shouldPromptTaxiNotifications({ ...ready, isParticipant: false })).toBe(false);
  });

  it('stays quiet for a past post', () => {
    expect(shouldPromptTaxiNotifications({ ...ready, isPast: true })).toBe(false);
  });

  it('stays quiet once permission is granted', () => {
    expect(shouldPromptTaxiNotifications({ ...ready, permission: 'authorized' })).toBe(false);
    expect(shouldPromptTaxiNotifications({ ...ready, permission: 'provisional' })).toBe(false);
  });

  it('waits for the permission check instead of guessing', () => {
    expect(shouldPromptTaxiNotifications({ ...ready, permission: null })).toBe(false);
  });

  it('stays quiet on a device that already saw it', () => {
    expect(shouldPromptTaxiNotifications({ ...ready, seen: true })).toBe(false);
  });
});
