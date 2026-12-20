import { describe, expect, it } from 'vitest';
import { SECTION_GAP } from './building-sections.rules';
import { activeSectionAt, bottomSpacerHeight, sectionScrollY, spyReduce, type SpyState } from './section-spy.rules';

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

describe('bottomSpacerHeight', () => {
  it('fills what the last section and the padding after it leave short of the viewport', () => {
    // Act & Assert
    expect(bottomSpacerHeight(800, 200, 60)).toBe(540);
  });

  it('is 0 once the last section and its padding fill the viewport', () => {
    // Act & Assert
    expect(bottomSpacerHeight(800, 900, 60)).toBe(0);
    expect(bottomSpacerHeight(800, 740, 60)).toBe(0);
  });

  it('follows the viewport, so a taller sheet needs more and a shorter one less', () => {
    // Act & Assert
    expect(bottomSpacerHeight(500, 200, 60)).toBe(240);
    expect(bottomSpacerHeight(1100, 200, 60)).toBe(840);
  });

  it('adds nothing before the viewport or the last section is measured', () => {
    // Act & Assert
    expect(bottomSpacerHeight(0, 200, 60)).toBe(0);
    expect(bottomSpacerHeight(800, 0, 60)).toBe(0);
  });
});

describe('the end of the list', () => {
  const VIEWPORT = 800;
  const LAST_HEIGHT = 200;
  const TRAILING = 60;
  const SHORT_TOPS = [0, 600, 1300, 1500];
  const contentWith = (spacer: number) => SHORT_TOPS[3] + LAST_HEIGHT + spacer + TRAILING;

  it('reads the section before a short last one while the list rests on it, once the spacer lets it reach the top', () => {
    // Arrange
    const content = contentWith(bottomSpacerHeight(VIEWPORT, LAST_HEIGHT, TRAILING));

    // Act
    const y = sectionScrollY(SHORT_TOPS[2], content, VIEWPORT);

    // Assert
    expect(y).toBe(1300);
    expect(activeSectionAt(SHORT_TOPS, y, content - VIEWPORT)).toBe(2);
  });

  it('reads the last section instead with no spacer, since the list stops short of the section tapped', () => {
    // Arrange
    const content = contentWith(0);

    // Act
    const y = sectionScrollY(SHORT_TOPS[2], content, VIEWPORT);

    // Assert
    expect(y).toBe(content - VIEWPORT);
    expect(activeSectionAt(SHORT_TOPS, y, content - VIEWPORT)).toBe(3);
  });

  it('puts the last section at the top of the list when it is tapped', () => {
    // Arrange
    const content = contentWith(bottomSpacerHeight(VIEWPORT, LAST_HEIGHT, TRAILING));

    // Act
    const y = sectionScrollY(SHORT_TOPS[3], content, VIEWPORT);

    // Assert
    expect(y).toBe(1500);
    expect(activeSectionAt(SHORT_TOPS, y, content - VIEWPORT)).toBe(3);
  });
});

describe('a jump that leaves the gap above a section under the header', () => {
  const VIEWPORT = 800;
  const LAST_HEIGHT = 200;
  const TRAILING = 60;
  const TOPS = [0, 600, 1300, 1500];
  const lastBelowGap = LAST_HEIGHT - SECTION_GAP;
  const content = TOPS[3] + LAST_HEIGHT + bottomSpacerHeight(VIEWPORT, lastBelowGap, TRAILING) + TRAILING;

  it('lands the heading of a middle section at the top, and reads that section as on', () => {
    // Act
    const y = sectionScrollY(TOPS[1] + SECTION_GAP, content, VIEWPORT);

    // Assert
    expect(y).toBe(616);
    expect(activeSectionAt(TOPS, y, content - VIEWPORT)).toBe(1);
  });

  it('lands the heading of the last section at the top too, because the spacer counts what lies below the gap', () => {
    // Act
    const y = sectionScrollY(TOPS[3] + SECTION_GAP, content, VIEWPORT);

    // Assert
    expect(y).toBe(1516);
    expect(activeSectionAt(TOPS, y, content - VIEWPORT)).toBe(3);
  });
});
