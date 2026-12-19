import { describe, expect, it } from 'vitest';
import type { BuildingFacility, FacilityKind, FloorInfo } from '../building.types';
import { floorOrderOf, toFacilityRows } from './facilities.rules';

const facility = (kind: FacilityKind, floor: string | null, label: string = kind): BuildingFacility => ({
  id: `${kind}-${floor}-${label}`,
  kind,
  label: { ko: label, en: `${label} (en)` },
  name: { ko: 'n', en: 'n' },
  floor,
  spaceCd: null,
});

const FLOORS: FloorInfo[] = [
  { floor: { ko: '지하1층', en: 'B1' }, departments: [], spaces: [] },
  { floor: { ko: '1층', en: '1F' }, departments: [], spaces: [] },
  { floor: { ko: '5층', en: '5F' }, departments: [], spaces: [] },
];

describe('floorOrderOf', () => {
  it('puts a basement below the ground floor, deepest first', () => {
    // Act & Assert
    expect(['5층', '지하1층', '1층', '지하2층'].sort((a, b) => floorOrderOf(a) - floorOrderOf(b))).toStrictEqual([
      '지하2층',
      '지하1층',
      '1층',
      '5층',
    ]);
  });
});

describe('toFacilityRows', () => {
  it('writes one row for each kind, with its floors from the lowest up, in the server kind order', () => {
    // Arrange
    const facilities = [
      facility('cafe', '1층'),
      facility('printer', '5층'),
      facility('printer', '1층'),
      facility('printer', '1층'),
      facility('aed', '지하1층'),
    ];

    // Act
    const rows = toFacilityRows(facilities, FLOORS, 'ko');

    // Assert
    expect(rows.map((r) => [r.label, r.floors])).toStrictEqual([
      ['printer', '1층 · 5층'],
      ['cafe', '1층'],
      ['aed', '지하1층'],
    ]);
  });

  it('names the label and the floors in English, and a floor the building does not list by its number', () => {
    // Arrange
    const facilities = [facility('printer', '5층'), facility('printer', '7층')];

    // Act
    const [row] = toFacilityRows(facilities, FLOORS, 'en');

    // Assert
    expect(row.label).toBe('printer (en)');
    expect(row.floors).toBe('5F · 7F');
  });

  it('keeps a floor no room lists, named as SKKU wrote it', () => {
    // Act
    const [row] = toFacilityRows([facility('atm', '7층')], FLOORS, 'ko');

    // Assert
    expect(row.floors).toBe('7층');
  });

  it('writes a row with no floors when SKKU gave the kind none', () => {
    // Act
    const rows = toFacilityRows([facility('aed', null)], FLOORS, 'ko');

    // Assert
    expect(rows).toStrictEqual([{ key: 'aed', label: 'aed', floors: '' }]);
  });

  it('writes one row for each label of other, after the known kinds', () => {
    // Arrange
    const facilities = [
      facility('other', '1층', '수유실'),
      facility('printer', '1층'),
      facility('other', '5층', '수유실'),
      facility('other', '1층', '휴게실'),
    ];

    // Act
    const rows = toFacilityRows(facilities, FLOORS, 'ko');

    // Assert
    expect(rows.map((r) => [r.label, r.floors])).toStrictEqual([
      ['printer', '1층'],
      ['수유실', '1층 · 5층'],
      ['휴게실', '1층'],
    ]);
  });

  it('writes no rows for a building with no facilities', () => {
    // Act & Assert
    expect(toFacilityRows([], FLOORS, 'ko')).toStrictEqual([]);
  });
});
