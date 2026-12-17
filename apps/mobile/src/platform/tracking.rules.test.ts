import { describe, expect, test } from 'vitest';
import { needsMetaTrackingFlag } from './tracking.rules';

describe('needsMetaTrackingFlag', () => {
  test.each([
    ['ios', '16.4', 'granted', true],
    ['ios', '16.7.2', 'granted', true],
    ['ios', '15.8', 'granted', true],
    ['ios', '16.4', 'denied', false],
    ['ios', '16.4', 'undetermined', false],
    ['ios', '17.0', 'granted', false],
    ['ios', '17.4.1', 'granted', false],
    ['ios', '26.0', 'granted', false],
    ['android', 16, 'granted', false],
    ['android', 34, 'granted', false],
    ['ios', '', 'granted', false],
    ['ios', 'beta', 'granted', false],
  ] as const)('%s %s with the answer %s needs the flag: %s', (os, version, status, expected) => {
    expect(needsMetaTrackingFlag(os, version, status)).toBe(expected);
  });
});
