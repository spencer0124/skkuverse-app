import { describe, expect, it } from 'vitest';
import type { BuildingSearchResult, FloorInfo, SearchFacilityHit, SearchSpaceItem } from '../building.types';
import { insideSearchView, toInsideHitGroups, type InsideHitGroup } from './inside-search.rules';

const text = (ko: string, en: string) => ({ ko, en });

const floor = (ko: string, en: string, ...codes: string[]): FloorInfo => ({
  floor: text(ko, en),
  departments: [],
  spaces: codes.map((spaceCd) => ({ spaceCd, name: text(`${spaceCd}호`, spaceCd) })),
});

const FLOORS = [floor('1층', '1F', '61101', '61102'), floor('2층', '2F', '61201'), floor('3층', '3F')];

const room = (spaceCd: string, floorKo: string, floorEn: string): SearchSpaceItem => ({
  spaceCd,
  name: text(`${spaceCd}호`, `Room ${spaceCd}`),
  floor: text(floorKo, floorEn),
});

const printer = (id: string, floorKo: string, floorEn: string, spaceCd: string | null = null): SearchFacilityHit => ({
  id,
  kind: 'printer',
  label: text('프린터', 'Printer'),
  name: text(`프린트 ${id}`, `Print ${id}`),
  floor: text(floorKo, floorEn),
  spaceCd,
});

const result = (items: SearchSpaceItem[], facilities: SearchFacilityHit[]): BuildingSearchResult => ({
  keyword: 'q',
  buildingCount: 0,
  spaceCount: items.length,
  facilityCount: facilities.length,
  buildings: [],
  spaces: items.length === 0 ? [] : [{ buildNo: '61', campus: 'hssc', campusLabel: '인사캠', buildingName: text('수선관', 'Susun'), items }],
  facilities,
  counts: { building: { hssc: 0, nsc: 0, total: 0 }, space: { hssc: 0, nsc: 0, total: 0 } },
});

describe('toInsideHitGroups', () => {
  it('groups the hits under their floors in the order the floor guide lists them', () => {
    // Arrange
    const found = result([room('61201', '2층', '2F'), room('61101', '1층', '1F')], []);

    // Act
    const groups = toInsideHitGroups(found, FLOORS, 'ko');

    // Assert
    expect(groups.map((g) => [g.floorName, g.hits.map((h) => h.key)])).toStrictEqual([
      ['1층', ['room:61101']],
      ['2층', ['room:61201']],
    ]);
  });

  it('lists rooms before facilities on a floor, each in the server order', () => {
    // Arrange
    const found = result(
      [room('61102', '1층', '1F'), room('61101', '1층', '1F')],
      [printer('a', '1층', '1F'), printer('b', '1층', '1F')],
    );

    // Act
    const [group] = toInsideHitGroups(found, FLOORS, 'ko');

    // Assert
    expect(group!.hits.map((h) => h.key)).toStrictEqual(['room:61102', 'room:61101', 'facility:a', 'facility:b']);
  });

  it('sends a room hit to its room, and a facility hit whose room is listed the same way', () => {
    // Arrange
    const found = result([room('61201', '2층', '2F')], [printer('a', '1층', '1F', '61102')]);

    // Act
    const groups = toInsideHitGroups(found, FLOORS, 'ko');

    // Assert
    expect(groups.flatMap((g) => g.hits.map((h) => h.target))).toStrictEqual([
      { floorIndex: 0, spaceCd: '61102' },
      { floorIndex: 1, spaceCd: '61201' },
    ]);
  });

  it('sends any other facility hit to the row of its floor, with no room', () => {
    // Act
    const [group] = toInsideHitGroups(result([], [printer('a', '2층', '2F')]), FLOORS, 'ko');

    // Assert
    expect(group!.hits[0]!.target).toStrictEqual({ floorIndex: 1, spaceCd: null });
  });

  it('leaves a hit with no row of its floor without a target, and its floor after the listed ones', () => {
    // Arrange
    const found = result([], [printer('a', '지하1층', 'B1'), printer('b', '1층', '1F')]);

    // Act
    const groups = toInsideHitGroups(found, FLOORS, 'ko');

    // Assert
    expect(groups.map((g) => g.floorName)).toStrictEqual(['1층', '지하1층']);
    expect(groups[1]!.hits[0]!.target).toBeNull();
  });

  it('lists a facility once when its room is already a hit', () => {
    // Arrange
    const found = result([room('61102', '1층', '1F')], [printer('a', '1층', '1F', '61102')]);

    // Act
    const [group] = toInsideHitGroups(found, FLOORS, 'ko');

    // Assert
    expect(group!.hits.map((h) => h.key)).toStrictEqual(['room:61102']);
  });

  it('writes floor and names in the app language', () => {
    // Act
    const [group] = toInsideHitGroups(result([room('61101', '1층', '1F')], []), FLOORS, 'en');

    // Assert
    expect(group!.floorName).toBe('1F');
    expect(group!.hits[0]).toMatchObject({ kind: 'room', code: '61101', name: 'Room 61101' });
  });

  it('has no groups for no hits', () => {
    // Act & Assert
    expect(toInsideHitGroups(result([], []), FLOORS, 'ko')).toStrictEqual([]);
  });
});

describe('insideSearchView', () => {
  const GROUPS: InsideHitGroup[] = [{ key: '1층', floorName: '1층', hits: [] }];
  const settled = { isFetching: false, isError: false };

  it('shows nothing but the dimmed sheet for a blank query', () => {
    // Act & Assert
    expect(insideSearchView('  ', { ...settled, groups: null })).toBe('idle');
  });

  it('waits on a query that has no answer yet', () => {
    // Act & Assert
    expect(insideSearchView('61', { ...settled, isFetching: true, groups: null })).toBe('loading');
  });

  it('shows the results, and the empty and failed states, once the answer is in', () => {
    // Act & Assert
    expect(insideSearchView('61', { ...settled, groups: GROUPS })).toBe('results');
    expect(insideSearchView('61', { ...settled, groups: [] })).toBe('empty');
    expect(insideSearchView('61', { ...settled, isError: true, groups: null })).toBe('error');
  });
});
