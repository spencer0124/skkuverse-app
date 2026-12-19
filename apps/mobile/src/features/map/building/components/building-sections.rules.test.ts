import { describe, expect, it } from 'vitest';
import { chipScrollX, visibleSections } from './building-sections.rules';

const ALL = { hasCalendar: true, onHsscMap: true, hasFloors: true, hasFacilities: true };
const NONE = { hasCalendar: false, onHsscMap: false, hasFloors: false, hasFacilities: false };

describe('visibleSections', () => {
  it('lists every section in the sheet order for a building that has them all', () => {
    // Act & Assert
    expect(visibleSections(ALL)).toStrictEqual(['calendar', 'indoorMap', 'floors', 'facilities', 'accessibility', 'info']);
  });

  it('keeps accessibility and info for a building that has nothing else', () => {
    // Act & Assert
    expect(visibleSections(NONE)).toStrictEqual(['accessibility', 'info']);
  });

  it.each([
    ['hasCalendar', 'calendar'],
    ['onHsscMap', 'indoorMap'],
    ['hasFloors', 'floors'],
    ['hasFacilities', 'facilities'],
  ] as const)('leaves out only the section that %s says is empty', (flag, id) => {
    // Act
    const shown = visibleSections({ ...ALL, [flag]: false });

    // Assert
    expect(shown).not.toContain(id);
    expect(shown).toHaveLength(5);
  });
});

describe('chipScrollX', () => {
  const chip = { x: 300, width: 80 };

  it('leaves a chip alone that sits wholly in view', () => {
    // Act & Assert
    expect(chipScrollX(chip, 200, 400, 20)).toBeNull();
  });

  it('scrolls a chip cut off at the right edge in, with a margin', () => {
    // Act & Assert
    expect(chipScrollX(chip, 0, 350, 20)).toBe(50);
  });

  it('scrolls a chip cut off at the left edge in, with a margin, and never below the start', () => {
    // Act & Assert
    expect(chipScrollX(chip, 290, 400, 20)).toBe(280);
    expect(chipScrollX({ x: 10, width: 60 }, 40, 400, 20)).toBe(0);
  });

  it('does nothing before the row has a width', () => {
    // Act & Assert
    expect(chipScrollX(chip, 0, 0, 20)).toBeNull();
  });
});
