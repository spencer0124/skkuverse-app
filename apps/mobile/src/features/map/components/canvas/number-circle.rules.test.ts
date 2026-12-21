import { describe, expect, it } from 'vitest';
import { numberCircleLook, toBadgeKey } from './number-circle.rules';

describe('numberCircleLook', () => {
  it('is the plain circle, exactly as before counts existed, with no count', () => {
    expect(numberCircleLook(16, undefined)).toStrictEqual({ width: 16, height: 16, anchor: { x: 0.5, y: 1.0 }, badge: null });
    expect(numberCircleLook(20, undefined)).toStrictEqual({ width: 20, height: 20, anchor: { x: 0.5, y: 1.0 }, badge: null });
    expect(numberCircleLook(16, 0)).toStrictEqual(numberCircleLook(16, undefined));
  });

  it('keeps the circle where it was under a badge: same centre column, bottom edge on the coordinate', () => {
    const look = numberCircleLook(16, 2);

    expect(look).toStrictEqual({ width: 24, height: 24, anchor: { x: 0.5, y: 20 / 24 }, badge: '2' });
    expect(numberCircleLook(32, 1).width).toBe(48);
  });

  it('spells counts to nine, then 9+', () => {
    expect([1, 9, 10, 42].map(toBadgeKey)).toStrictEqual(['1', '9', '9p', '9p']);
  });
});
