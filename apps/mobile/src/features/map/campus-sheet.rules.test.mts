import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CAMPUS_SHEET_DETENTS } from './campus-sheet.rules.ts';

describe('CAMPUS_SHEET_DETENTS', () => {
  it('opens at its floor', () => {
    assert.equal(CAMPUS_SHEET_DETENTS.initial, 'small');
    assert.equal(CAMPUS_SHEET_DETENTS.percents[0], 24);
  });

  it('holds whole percents, never fractions of one', () => {
    for (const percent of CAMPUS_SHEET_DETENTS.percents) {
      assert.ok(Number.isInteger(percent) && percent > 1, `${percent} is not a whole percent`);
    }
  });

  it('keeps the two stops ascending and apart', () => {
    const [small, medium] = CAMPUS_SHEET_DETENTS.percents;
    assert.ok(medium - small >= 10, `${small} / ${medium} read as one stop`);
  });
});
