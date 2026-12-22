import { describe, expect, it } from 'vitest';
import { MAX_PARTICIPANTS } from '../taxi.constants';
import { toSeats } from './seats.rules';

describe('toSeats', () => {
  it.each([
    ['an empty car', 0, [false, false, false, false], '4명 중 0명 참여'],
    ['one rider', 1, [true, false, false, false], '4명 중 1명 참여'],
    ['two riders', 2, [true, true, false, false], '4명 중 2명 참여'],
    ['a full car', 4, [true, true, true, true], '4명 중 4명 참여'],
    ['more riders than seats, clamped to the full car', 5, [true, true, true, true], '4명 중 4명 참여'],
    ['a negative count, clamped to the empty car', -1, [false, false, false, false], '4명 중 0명 참여'],
  ] as const)('fills the first seats for %s', (_name, count, filled, label) => {
    expect(toSeats(count)).toStrictEqual({ filled, label });
  });

  it('draws one seat per place the post offers', () => {
    expect(toSeats(1).filled).toHaveLength(MAX_PARTICIPANTS);
  });
});
