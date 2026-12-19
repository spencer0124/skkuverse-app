import { describe, expect, it } from 'vitest';
import { activeSectionAt, collapseProgress, sectionScrollY, spyReduce, type SpyState } from './section-spy.rules';

const TOPS = [0, 600, 1300, 1700];

describe('activeSectionAt', () => {
  it('turns the first section on at the top of the list', () => {
    // Act & Assert
    expect(activeSectionAt(TOPS, 0, 2000)).toBe(0);
  });

  it('turns a section on when its top reaches the top of the list, give or take a pixel', () => {
    // Act & Assert
    expect(activeSectionAt(TOPS, 600 - 3, 2000)).toBe(0);
    expect(activeSectionAt(TOPS, 600 - 2, 2000)).toBe(1);
  });

  it('reads the last section whose top has passed', () => {
    // Act & Assert
    expect(activeSectionAt(TOPS, 1250, 2000)).toBe(1);
    expect(activeSectionAt(TOPS, 1300, 2000)).toBe(2);
  });

  it('reads the last section at the end of the list, though it cannot reach the top', () => {
    // Act & Assert
    expect(activeSectionAt(TOPS, 1000, 1000)).toBe(3);
  });

  it('skips a section not yet measured, and has none for no sections', () => {
    // Act & Assert
    expect(activeSectionAt([0, Infinity], 900, 2000)).toBe(0);
    expect(activeSectionAt([Infinity], 0, 2000)).toBe(-1);
    expect(activeSectionAt([], 500, 2000)).toBe(-1);
  });
});

describe('spyReduce', () => {
  const following = (section: number): SpyState => ({ kind: 'following', section });

  it('follows the section the list reads when no chip was tapped', () => {
    // Act & Assert
    expect(spyReduce(following(0), { type: 'spy', section: 2, y: 900 })).toStrictEqual(following(2));
  });

  it('returns the same state when the reading has not changed', () => {
    // Arrange
    const state = following(1);

    // Act & Assert
    expect(spyReduce(state, { type: 'spy', section: 1, y: 700 })).toBe(state);
  });

  it('holds a tapped chip while the list scrolls to its section', () => {
    // Arrange
    const held = spyReduce(following(0), { type: 'tap', section: 3, y: 1000, fromY: 0 });

    // Act
    const midway = spyReduce(held, { type: 'spy', section: 1, y: 400 });

    // Assert
    expect(held).toStrictEqual({ kind: 'held', section: 3, y: 1000 });
    expect(midway).toBe(held);
  });

  it('lets go of the hold when the list lands on the tapped offset, whichever section it reads there', () => {
    // Arrange
    const held = spyReduce(following(0), { type: 'tap', section: 2, y: 1000, fromY: 0 });

    // Act & Assert
    expect(spyReduce(held, { type: 'spy', section: 3, y: 1000 })).toStrictEqual(following(2));
  });

  it('never holds a tap that needs no scroll', () => {
    // Act & Assert
    expect(spyReduce(following(0), { type: 'tap', section: 1, y: 500, fromY: 500 })).toStrictEqual(following(1));
  });

  it('lets go of the hold when the reader drags', () => {
    // Arrange
    const held: SpyState = { kind: 'held', section: 3, y: 1000 };

    // Act & Assert
    expect(spyReduce(held, { type: 'drag' })).toStrictEqual(following(3));
    expect(spyReduce(following(1), { type: 'drag' })).toStrictEqual(following(1));
  });
});

describe('sectionScrollY', () => {
  it('scrolls a section to the top of the list', () => {
    // Act & Assert
    expect(sectionScrollY(600, 3000, 800)).toBe(600);
  });

  it('does not scroll past what the list can bring to the top', () => {
    // Act & Assert
    expect(sectionScrollY(1700, 2000, 800)).toBe(1200);
  });

  it('never scrolls above the top, and trusts an unmeasured viewport', () => {
    // Act & Assert
    expect(sectionScrollY(-10, 3000, 800)).toBe(0);
    expect(sectionScrollY(1700, 0, 0)).toBe(1700);
  });
});

describe('collapseProgress', () => {
  it('runs from 0 at the top to 1 once the distance has scrolled by, and holds there', () => {
    // Act & Assert
    expect(collapseProgress(0, 8)).toBe(0);
    expect(collapseProgress(4, 8)).toBe(0.5);
    expect(collapseProgress(500, 8)).toBe(1);
  });

  it('reads a pull past the top as 0', () => {
    // Act & Assert
    expect(collapseProgress(-30, 8)).toBe(0);
  });
});
