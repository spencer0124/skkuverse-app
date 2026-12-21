import { describe, it, expect } from 'vitest';
import { dampedSpring } from './spring.rules';

describe('dampedSpring', () => {
  it('rings once per response period', () => {
    const { mass, stiffness } = dampedSpring({ response: 0.33, ratio: 0.85 });
    expect((2 * Math.PI) / Math.sqrt(stiffness / mass)).toBeCloseTo(0.33, 9);
  });

  it('damps to the given fraction of critical damping', () => {
    const { mass, stiffness, damping } = dampedSpring({ response: 0.17, ratio: 0.6 });
    expect(damping / (2 * Math.sqrt(stiffness * mass))).toBeCloseTo(0.6, 9);
    const critical = dampedSpring({ response: 0.5, ratio: 1 });
    expect(critical.damping ** 2).toBeCloseTo(4 * critical.stiffness * critical.mass, 9);
  });

  it.each([
    ['the lens slide', { response: 0.33, ratio: 0.85 }, { stiffness: 362, damping: 32.4 }],
    ['the lens trail', { response: 0.5, ratio: 1 }, { stiffness: 158, damping: 25.1 }],
    ['the press swell', { response: 0.17, ratio: 0.6 }, { stiffness: 1366, damping: 44.3 }],
    ['the tab bar minimize', { response: 0.4, ratio: 0.75 }, { stiffness: 246.7, damping: 23.6 }],
  ])('keeps the tuned feel of %s within half a percent', (_name, input, tuned) => {
    const spring = dampedSpring(input);
    expect(Math.abs(spring.stiffness / tuned.stiffness - 1)).toBeLessThan(0.005);
    expect(Math.abs(spring.damping / tuned.damping - 1)).toBeLessThan(0.005);
  });
});
