/** The prototype's frozen weeks. */

import { describe, expect, it } from 'vitest';
import { THIS_WEEK_WEEK_IDS, THIS_WEEK_WEEKS } from './this-week.constants';

describe('THIS_WEEK_WEEKS: the frozen weeks', () => {
  it.each(THIS_WEEK_WEEK_IDS)('reads %s whole, at its Monday 09:00 cut', (id) => {
    // Act
    const week = THIS_WEEK_WEEKS[id];

    // Assert
    expect(week.now).toBe(Date.parse(`${id}T09:00:00+09:00`));
    expect(week.items.length).toBeGreaterThan(0);
  });
});
