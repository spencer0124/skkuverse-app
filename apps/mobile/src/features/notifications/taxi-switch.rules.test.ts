import { describe, expect, it } from 'vitest';
import { isTaxiNotificationOn } from './taxi-switch.rules';

describe('isTaxiNotificationOn', () => {
  it.each([
    [undefined, true],
    [true, true],
    [false, false],
  ])('%s -> %s', (stored, expected) => {
    expect(isTaxiNotificationOn(stored)).toBe(expected);
  });
});
