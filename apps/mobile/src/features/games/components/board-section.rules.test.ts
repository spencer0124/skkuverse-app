import { describe, expect, it } from 'vitest';
import { boardSectionPlan, OPEN_LAYOUT } from './board-section.rules';

describe('boardSectionPlan', () => {
  it.each([
    ['an open section reads again on every mount, keeps its gap row and takes the height its rows need', OPEN_LAYOUT, 5, { refetchOnMount: true, dropsGapLine: false, fixedRows: null }],
    ['a carousel page reads nothing on a remount, drops the gap row and holds limit rows', { kind: 'carouselPage', reserveMine: false }, 3, { refetchOnMount: false, dropsGapLine: true, fixedRows: 3 }],
    ['a carousel page keeps one more row when a player is placed below the top', { kind: 'carouselPage', reserveMine: true }, 3, { refetchOnMount: false, dropsGapLine: true, fixedRows: 4 }],
  ] as const)('%s', (_name, layout, limit, expected) => {
    expect(boardSectionPlan(layout, limit)).toStrictEqual(expected);
  });
});
