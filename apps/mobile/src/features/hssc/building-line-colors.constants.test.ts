import { describe, expect, it } from 'vitest';
import { getHsscBuildingName } from './building-names.constants';
import { HSSC_BUILDING_LINE_COLORS } from './building-line-colors.constants';
import lineColors from './line-colors.constants';

const colorOf = (serverName: string) => HSSC_BUILDING_LINE_COLORS[getHsscBuildingName(serverName) ?? ''];

describe('HSSC_BUILDING_LINE_COLORS', () => {
  it('gives a building on the floor map the color of its line', () => {
    // Act & Assert
    expect(colorOf('수선관')).toBe(lineColors.line2);
    expect(colorOf('수선관(별관)')).toBe(lineColors.line3);
    expect(colorOf('600주년기념관')).toBe(lineColors.line10);
  });

  it('reads a variant spelling of a building as the building', () => {
    // Act & Assert
    expect(colorOf('수선관별관')).toBe(lineColors.line3);
    expect(colorOf('중앙도서관')).toBe(lineColors.line9);
  });

  it('draws no passage as a building', () => {
    // Act & Assert
    expect(HSSC_BUILDING_LINE_COLORS['연결통로']).toBeUndefined();
  });

  it('gives a building off the floor map, or on it with no line of its own, no color', () => {
    // Act & Assert
    expect(colorOf('정문')).toBeUndefined();
    expect(colorOf('다산경제관')).toBeUndefined();
  });
});
