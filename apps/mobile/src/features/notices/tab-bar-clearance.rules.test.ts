import { describe, it, expect } from 'vitest';
import { bottomClearance } from './tab-bar-clearance.rules';

describe('bottomClearance', () => {
  const safeBottom = 34;

  it.each([
    { tabBarInset: 0, expected: 34 },
    { tabBarInset: 33, expected: 34 },
    { tabBarInset: 34, expected: 34 },
    { tabBarInset: 35, expected: 35 },
    { tabBarInset: 83, expected: 83 },
  ])('a $tabBarInset tab bar inset over a 34 safe area clears $expected', ({ tabBarInset, expected }) => {
    expect(bottomClearance({ tabBarInset, safeBottom })).toBe(expected);
  });

  it('is the safe area alone when the shell reports no bar', () => {
    expect(bottomClearance({ tabBarInset: 0, safeBottom: 0 })).toBe(0);
    expect(bottomClearance({ tabBarInset: 0, safeBottom: 21 })).toBe(21);
  });
});
