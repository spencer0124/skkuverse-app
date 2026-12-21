import { describe, expect, it } from 'vitest';
import { holdLockAt, type ScrollLockContext } from './list-hold.rules';

const lockOffsetOf = (context: ScrollLockContext) =>
  context.shouldLockInitialPosition ? (context.initialContentOffsetY ?? 0) : 0;

describe('holdLockAt', () => {
  it("makes gorhom's lock put the list back to the held offset rather than its top", () => {
    const context: ScrollLockContext = { shouldLockInitialPosition: false, initialContentOffsetY: 0 };

    holdLockAt(context, 640);

    expect(lockOffsetOf(context)).toBe(640);
  });

  it('replaces the offset a handle drag captured before', () => {
    const context: ScrollLockContext = { shouldLockInitialPosition: true, initialContentOffsetY: 120 };

    holdLockAt(context, 0);

    expect(lockOffsetOf(context)).toBe(0);
  });
});
