import { describe, it, expect } from 'vitest';
import { isNoticeTabEnabled } from './notice-tab-enabled.rules';

describe('isNoticeTabEnabled', () => {
  it('is on when the preferences carry no map at all', () => {
    expect(isNoticeTabEnabled(undefined, 'dept')).toBe(true);
  });

  it('is on for a tab the map does not name, so a new server tab reaches existing users', () => {
    expect(isNoticeTabEnabled({ library: false }, 'dept')).toBe(true);
  });

  it('is on for an explicit true', () => {
    expect(isNoticeTabEnabled({ dept: true }, 'dept')).toBe(true);
  });

  it('is off only for an explicit false', () => {
    expect(isNoticeTabEnabled({ dept: false }, 'dept')).toBe(false);
  });
});
