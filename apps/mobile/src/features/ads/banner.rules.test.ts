import { describe, expect, it } from 'vitest';
import { bannerSlotHeight } from './banner.rules';

describe('bannerSlotHeight', () => {
  it.each([
    [320, 50],
    [360, 56],
    [393, 61],
    [411.43, 64],
    [432, 68],
    [433, 68],
    [526, 68],
    [527, 68],
    [600, 77],
    [633, 81],
    [656, 81],
    [728, 90],
    [1280, 90],
  ])('reserves the standard anchored height on Android at width %d', (width, height) => {
    expect(bannerSlotHeight('android', { width, height: 900 })).toBe(height);
  });

  it.each([
    [360, 54],
    [300, 50],
  ])('caps the Android banner at 15%% of a %d dp tall window', (height, expected) => {
    expect(bannerSlotHeight('android', { width: 800, height })).toBe(expected);
  });

  it.each([
    [400, 50],
    [401, 60],
    [728, 60],
    [729, 90],
  ])('reserves the anchored step on iOS at width %d', (width, height) => {
    expect(bannerSlotHeight('ios', { width, height: 900 })).toBe(height);
  });
});
