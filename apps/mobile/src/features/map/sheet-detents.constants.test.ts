import { describe, expect, it } from 'vitest';
import { isRootPullDown } from './sheet-detents.constants';
import { MAP_SHEET_PROFILES } from './sheet-stack.constants';

describe('isRootPullDown: the transit root pulled down from its opening level toward the map', () => {
  const opening = MAP_SHEET_PROFILES.transitRoot.opening;

  it('is a settle below the opening, from the opening or above it', () => {
    expect(isRootPullDown('max', 'min', opening)).toBe(true);
    expect(isRootPullDown('page', 'min', opening)).toBe(true);
  });

  it('is not a settle that stays at or above the opening', () => {
    expect(isRootPullDown('max', 'page', opening)).toBe(false);
    expect(isRootPullDown('page', 'max', opening)).toBe(false);
    expect(isRootPullDown('max', 'max', opening)).toBe(false);
  });

  it('is not a settle that was already below the opening, as a tab switch re-reports the remembered level', () => {
    expect(isRootPullDown('min', 'min', opening)).toBe(false);
  });

  it('on the three-level root, which opens at max, a pull to mid or min is a pull-down', () => {
    expect(MAP_SHEET_PROFILES.transitRoot.levels).toEqual(['min', 'mid', 'max']);
    expect(opening).toBe('max');
    expect(isRootPullDown('max', 'mid', opening)).toBe(true);
    expect(isRootPullDown('max', 'min', opening)).toBe(true);
    expect(isRootPullDown('mid', 'min', opening)).toBe(false);
  });
});
