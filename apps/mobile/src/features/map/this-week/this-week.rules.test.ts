import { describe, expect, it } from 'vitest';
import { mapRootSheetOf } from './this-week.rules';

describe('the thisWeekSheet gate', () => {
  it('fills the map tab root sheet with the feed, under its own name, where the gate is open', () => {
    // Act
    const sheet = mapRootSheetOf(true);
    // Assert
    expect(sheet).toStrictEqual({ body: 'feed', label: 'thisWeek.a11y.sheet' });
  });

  it('leaves the same sheet empty, under the plain campus name, where it is closed', () => {
    // Act
    const sheet = mapRootSheetOf(false);
    // Assert: no body and no fallback, and no screen reader names the feed.
    expect(sheet).toStrictEqual({ body: null, label: 'map.sheet.a11y.root' });
  });
});
