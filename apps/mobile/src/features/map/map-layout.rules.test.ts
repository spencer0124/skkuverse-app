import { describe, expect, it, vi } from 'vitest';
import { modalCardBottomGapOf } from './map-layout.rules';

vi.mock('@skkuverse/sds', () => ({ GLASS_BUTTON_GROUP_SIZE: 44, GLASS_CHIP_HEIGHT: 39 }));

describe('modalCardBottomGapOf: where a portalled card floats, in window terms', () => {
  it('has no gap without glass, where the card attaches to the bottom', () => {
    expect(modalCardBottomGapOf(false, { window: 844, container: 760 }, 8)).toBeNull();
  });

  it('floats the card over the inline sheet’s bottom edge once the container is measured', () => {
    expect(modalCardBottomGapOf(true, { window: 844, container: 760 }, 8)).toBe(92);
  });

  it('floats the card at the float inset alone before the container is measured', () => {
    expect(modalCardBottomGapOf(true, { window: 844, container: 0 }, 8)).toBe(8);
  });
});
