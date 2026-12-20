import { describe, expect, it } from 'vitest';
import type { BuildingConnection, BuildingFacility, FacilityKind, FloorInfo } from '../building.types';
import {
  facilityChipsOnFloor,
  facilityFactsOnFloor,
  connectionFactsOf,
  floorIndexOfName,
  floorIndexOfSpace,
  floorLabel,
  summarizeConnections,
  summarizeFacilityIcons,
  toConnectionChipsByFloorBadge,
  toFloorRows,
  type ConnectionChip,
  type FacilityChip,
  type FloorFact,
} from './floor-guide.rules';
const space = (spaceCd: string) => ({ spaceCd, name: { ko: spaceCd, en: spaceCd } });

const FLOORS: FloorInfo[] = [
  { floor: { ko: '지하1층', en: 'B1' }, departments: [], spaces: [space('1B101'), space('1B102')] },
  { floor: { ko: '1층', en: '1F' }, departments: [], spaces: [space('10101')] },
  { floor: { ko: '2층', en: '2F' }, departments: [], spaces: [space('10201')] },
];

const passage = (targetSkkuId: number, target: string, from: string, to: string): BuildingConnection => ({
  targetSkkuId,
  targetName: { ko: target, en: `${target} Hall` },
  fromFloor: { ko: from, en: from },
  toFloor: { ko: to, en: to },
});

const PASSAGES: BuildingConnection[] = [
  passage(9, '국제관', '지하1층', '1층'),
  passage(7, '경영관', '지하1층', '지하2층'),
  passage(7, '경영관', '2층', '3층'),
];

describe('floorIndexOfSpace', () => {
  it('opens the floor that holds the highlighted space', () => {
    // Act & Assert
    expect(floorIndexOfSpace(FLOORS, '1B102')).toBe(0);
    expect(floorIndexOfSpace(FLOORS, '10201')).toBe(2);
  });

  it('opens no floor without a highlight, or for a space the building does not list', () => {
    // Act & Assert
    expect(floorIndexOfSpace(FLOORS, undefined)).toBe(null);
    expect(floorIndexOfSpace(FLOORS, '')).toBe(null);
    expect(floorIndexOfSpace(FLOORS, '99999')).toBe(null);
    expect(floorIndexOfSpace([], '1B101')).toBe(null);
  });
});

const facility = (kind: FacilityKind, floor: string | null, id = `${kind}-${floor}`): BuildingFacility => ({
  id,
  kind,
  label: { ko: kind, en: kind },
  name: { ko: id, en: id },
  floor,
  spaceCd: null,
});

describe('floorIndexOfName', () => {
  it('finds a floor by the Korean name a connection or a facility carries', () => {
    // Act & Assert
    expect(floorIndexOfName(FLOORS, '지하1층')).toBe(0);
    expect(floorIndexOfName(FLOORS, '2층')).toBe(2);
  });

  it('finds no floor for a name the building does not list, or for none', () => {
    // Act & Assert
    expect(floorIndexOfName(FLOORS, '9층')).toBe(null);
    expect(floorIndexOfName(FLOORS, undefined)).toBe(null);
    expect(floorIndexOfName(FLOORS, '')).toBe(null);
  });
});

describe('floorLabel', () => {
  const ART: FloorInfo = { floor: { ko: '6층', en: '6F' }, departments: ['미술학과', '디자인학과'], spaces: [] };
  const PLAIN: FloorInfo = { floor: { ko: '1층', en: '1F' }, departments: [], spaces: [] };

  it('joins the departments of a floor with a middle dot', () => {
    // Act & Assert
    expect(floorLabel(ART, 'ko')).toBe('미술학과 · 디자인학과');
  });

  it('names a floor with no department by the floor', () => {
    // Act & Assert
    expect(floorLabel(PLAIN, 'ko')).toBe('1층');
  });

  it('names the floor in English and Chinese, since the departments are Korean', () => {
    // Act & Assert
    expect(floorLabel(ART, 'en')).toBe('6F');
    expect(floorLabel(PLAIN, 'en')).toBe('1F');
  });
});

describe('facilityChipsOnFloor', () => {
  it('lists each kind once, in the server order, and leaves out other', () => {
    // Arrange
    const facilities = [
      facility('aed', '1층'),
      facility('printer', '1층', 'p1'),
      facility('printer', '1층', 'p2'),
      facility('other', '1층'),
      facility('cafe', '1층'),
      facility('atm', '2층'),
    ];

    // Act & Assert
    expect(facilityChipsOnFloor(facilities, '1층', 'ko').map((c) => c.kind)).toStrictEqual(['printer', 'cafe', 'aed']);
    expect(facilityChipsOnFloor(facilities, '2층', 'ko').map((c) => c.kind)).toStrictEqual(['atm']);
  });

  it('labels a chip with the kind in the app language', () => {
    // Arrange
    const printer: BuildingFacility = { ...facility('printer', '1층'), label: { ko: '프린터', en: 'Printer' } };

    // Act & Assert
    expect(facilityChipsOnFloor([printer], '1층', 'ko')).toStrictEqual([{ kind: 'printer', label: '프린터' }]);
    expect(facilityChipsOnFloor([printer], '1층', 'en')).toStrictEqual([{ kind: 'printer', label: 'Printer' }]);
  });

  it('gives a floor with no facility, or a facility with no floor, no kinds', () => {
    // Act & Assert
    expect(facilityChipsOnFloor([facility('printer', null)], '1층', 'ko')).toStrictEqual([]);
    expect(facilityChipsOnFloor([], '1층', 'ko')).toStrictEqual([]);
  });
});

const chipsOf = (kinds: FacilityChip['kind'][]): FacilityChip[] => kinds.map((kind) => ({ kind, label: `${kind} label` }));

describe('summarizeFacilityIcons', () => {
  it('shows no icon for a floor with no kind', () => {
    // Act & Assert
    expect(summarizeFacilityIcons([])).toStrictEqual({ shown: [], extra: 0, label: '' });
  });

  it('shows all three kinds of a floor that has three, with no count', () => {
    // Arrange
    const chips = chipsOf(['printer', 'cafe', 'aed']);

    // Act
    const summary = summarizeFacilityIcons(chips);

    // Assert
    expect(summary.shown).toStrictEqual(chips);
    expect(summary.extra).toBe(0);
  });

  it('shows the first three in the server order and counts the rest, and still names every kind to a screen reader', () => {
    // Arrange
    const chips = chipsOf(['printer', 'store', 'cafe', 'atm', 'aed']);

    // Act
    const summary = summarizeFacilityIcons(chips);

    // Assert
    expect(summary.shown.map((c) => c.kind)).toStrictEqual(['printer', 'store', 'cafe']);
    expect(summary.extra).toBe(2);
    expect(summary.label).toBe('printer label, store label, cafe label, atm label, aed label');
  });
});

describe('summarizeConnections', () => {
  const chip = (targetSkkuId: number, label: string): ConnectionChip => ({ label, targetSkkuId, toFloor: '1층' });

  it('has nothing to say about a floor with no connection', () => {
    // Act & Assert
    expect(summarizeConnections([])).toStrictEqual({ kind: 'none' });
  });

  it('keeps the one connection of a floor as it is, so a tap can open the target on its floor', () => {
    // Arrange
    const only = chip(9, '국제관 1F');

    // Act & Assert
    expect(summarizeConnections([only])).toStrictEqual({ kind: 'single', chip: only });
  });

  it('counts two or more connections instead of naming them', () => {
    // Act & Assert
    expect(summarizeConnections([chip(9, '국제관 1F'), chip(7, '경영관 B2')])).toStrictEqual({ kind: 'many', count: 2 });
    expect(summarizeConnections([chip(1, 'a'), chip(2, 'b'), chip(3, 'c')])).toStrictEqual({ kind: 'many', count: 3 });
  });
});

const placed = (
  kind: FacilityKind,
  label: string,
  name: string,
  floor: string | null,
  spaceCd: string | null,
  id = `${label}-${name}-${spaceCd}`,
): BuildingFacility => ({
  id,
  kind,
  label: { ko: label, en: `${label} en` },
  name: { ko: name, en: `${name} en` },
  floor,
  spaceCd,
});

const rowsOf = (facts: FloorFact[]) => facts.map((fact) => [fact.label, fact.value.kind === 'text' ? fact.value.text : fact.value.links.map((l) => l.label)]);

describe('facilityFactsOnFloor', () => {
  it('makes a row of each kind that says where it is, in the order of the server', () => {
    // Arrange
    const facilities = [
      placed('cafe', '카페', '커피빈', '지하2층', '2B216'),
      placed('printer', '프린터', '복사실', '지하2층', '2B203'),
      placed('store', '매점', '법학관 매점', '지하2층', '2B205'),
    ];

    // Act
    const facts = facilityFactsOnFloor(facilities, '지하2층', 'ko');

    // Assert
    expect(rowsOf(facts)).toStrictEqual([
      ['프린터', '복사실 2B203'],
      ['카페', '커피빈 2B216'],
      ['매점', '2B205'],
    ]);
  });

  it('says the kind is there when the name only repeats it and the floor has no room code', () => {
    // Arrange
    const facilities = [
      placed('printer', '프린터', '수선관 1F 프린터 ', '1층', null),
      placed('vendingMachine', '자판기', '멀티자판기', '1층', null),
    ];

    // Act
    const facts = facilityFactsOnFloor(facilities, '1층', 'ko');

    // Assert
    expect(rowsOf(facts)).toStrictEqual([
      ['프린터', '있음'],
      ['자판기', '있음'],
    ]);
  });

  it('shows the name alone when there is no room code', () => {
    // Arrange
    const facilities = [placed('atm', 'ATM', '우리은행', '1층', null)];

    // Act & Assert
    expect(rowsOf(facilityFactsOnFloor(facilities, '1층', 'ko'))).toStrictEqual([['ATM', '우리은행']]);
  });

  it('keeps one row for a kind and joins its facilities with a middle dot', () => {
    // Arrange
    const facilities = [placed('printer', '프린터', '복사실', '1층', '10103'), placed('printer', '프린터', '프린터', '1층', '10110')];

    // Act & Assert
    expect(rowsOf(facilityFactsOnFloor(facilities, '1층', 'ko'))).toStrictEqual([['프린터', '복사실 10103 · 10110']]);
  });

  it('names a second facility of a kind only by what the first did not say', () => {
    // Arrange
    const facilities = [
      placed('atm', 'ATM', '우리은행', '1층', null),
      placed('atm', 'ATM', '우리은행 ATM(600주년기념관)', '1층', null),
    ];

    // Act & Assert
    expect(rowsOf(facilityFactsOnFloor(facilities, '1층', 'ko'))).toStrictEqual([['ATM', '우리은행']]);
  });

  it('lists a place twice only once, since the server sends the same AED for a floor twice', () => {
    // Arrange
    const facilities = [
      placed('aed', 'AED', '제세동기(AED)_학생회관', '2층', '80227', 'a1'),
      placed('aed', 'AED', '제세동기(AED)_학생회관', '2층', '80227', 'a2'),
    ];

    // Act & Assert
    expect(rowsOf(facilityFactsOnFloor(facilities, '2층', 'ko'))).toStrictEqual([['AED', '80227']]);
  });

  it('labels an other facility with its own label, one row for each, after the known kinds', () => {
    // Arrange
    const facilities = [
      placed('other', '패스트푸드', '뉴욕버거', '지하1층', null),
      placed('other', '우편', '우체국', '지하1층', '1B108'),
      placed('cafe', '카페', '커피앤(600주년기념관)', '지하1층', '1B102'),
      placed('other', '패스트푸드', '서브웨이', '지하1층', null),
    ];

    // Act
    const facts = facilityFactsOnFloor(facilities, '지하1층', 'ko');

    // Assert
    expect(rowsOf(facts)).toStrictEqual([
      ['카페', '커피앤(600주년기념관) 1B102'],
      ['패스트푸드', '뉴욕버거 · 서브웨이'],
      ['우편', '우체국 1B108'],
    ]);
    expect(new Set(facts.map((fact) => fact.key)).size).toBe(3);
  });

  it('skips a facility with no label, and none of another floor or of no floor', () => {
    // Arrange
    const facilities = [
      placed('other', '', '', '1층', null),
      placed('cafe', '카페', '카페', '2층', null),
      placed('atm', 'ATM', 'ATM', null, null),
    ];

    // Act & Assert
    expect(facilityFactsOnFloor(facilities, '1층', 'ko')).toStrictEqual([]);
    expect(facilityFactsOnFloor([], '1층', 'ko')).toStrictEqual([]);
  });

  it('writes the label and the name in the app language', () => {
    // Arrange
    const facilities = [placed('cafe', '카페', '커피빈', '1층', '10101')];

    // Act & Assert
    expect(rowsOf(facilityFactsOnFloor(facilities, '1층', 'en'))).toStrictEqual([['카페 en', '커피빈 en 10101']]);
  });

  it('writes the word for a kind with no place in the app language', () => {
    // Arrange
    const facilities = [placed('printer', '프린터', '수선관 1F 프린터 en', '1층', null)];

    // Act & Assert
    expect(rowsOf(facilityFactsOnFloor(facilities, '1층', 'en'))).toStrictEqual([['프린터 en', 'Available']]);
  });
});

describe('connectionFactsOf', () => {
  const chip = (label: string, targetSkkuId: number, toFloor: string): ConnectionChip => ({ label, targetSkkuId, toFloor });

  it('adds no row for a floor with no passage, or one, since the pill of the row already opens it', () => {
    // Act & Assert
    expect(connectionFactsOf([], 'ko')).toStrictEqual([]);
    expect(connectionFactsOf([chip('경영관 4F', 7, '4층')], 'ko')).toStrictEqual([]);
  });

  it('adds a row last that lists each target of two or more, in the server order', () => {
    // Arrange
    const chips = [chip('퇴계인문관 2F', 5, '2층'), chip('경영관 4F', 7, '4층')];

    // Act
    const facts = connectionFactsOf(chips, 'ko');

    // Assert
    expect(facts).toStrictEqual([{ key: 'connections', label: '연결통로', value: { kind: 'links', links: chips } }]);
  });

  it('labels the row in the app language', () => {
    // Act
    const [fact] = connectionFactsOf([chip('a', 1, '1층'), chip('b', 2, '1층')], 'en');

    // Assert
    expect(fact.label).toBe('Connections');
  });
});

describe('toConnectionChipsByFloorBadge', () => {
  it('puts each passage on the floor it leaves from, named for the building and floor it reaches', () => {
    // Act
    const chips = toConnectionChipsByFloorBadge(PASSAGES, 'ko');

    // Assert
    expect({ ...chips }).toStrictEqual({
      B1: [
        { label: '국제관 1F', targetSkkuId: 9, toFloor: '1층' },
        { label: '경영관 B2', targetSkkuId: 7, toFloor: '지하2층' },
      ],
      '2F': [{ label: '경영관 3F', targetSkkuId: 7, toFloor: '3층' }],
    });
  });

  it('names the chips in English when the app is, and still carries the Korean floor name', () => {
    // Act
    const chips = toConnectionChipsByFloorBadge(PASSAGES, 'en');

    // Assert
    expect(chips['2F']).toStrictEqual([{ label: '경영관 Hall 3F', targetSkkuId: 7, toFloor: '3층' }]);
  });

  it('gives a building without passages no chips', () => {
    // Act
    const chips = toConnectionChipsByFloorBadge([], 'ko');

    // Assert
    expect(Object.keys(chips)).toStrictEqual([]);
  });
});

describe('toFloorRows', () => {
  it('gives each floor its badge, label, facility kinds, passages and rooms, lowest floor first', () => {
    // Arrange
    const floors: FloorInfo[] = [
      { ...FLOORS[0], departments: ['건축학과'] },
      FLOORS[1],
      FLOORS[2],
    ];
    const facilities = [facility('printer', '지하1층'), facility('cafe', '1층')];

    // Act
    const rows = toFloorRows(floors, facilities, PASSAGES, 'ko');

    // Assert
    expect(rows.map((r) => [r.index, r.badge, r.label, r.facilityChips.map((c) => c.kind), r.connections.map((c) => c.label)])).toStrictEqual([
      [0, 'B1', '건축학과', ['printer'], ['국제관 1F', '경영관 B2']],
      [1, '1F', '1층', ['cafe'], []],
      [2, '2F', '2층', [], ['경영관 3F']],
    ]);
  });

  it('summarizes the icons and the connections of each floor for its row', () => {
    // Arrange
    const facilities = [facility('printer', '지하1층')];

    // Act
    const rows = toFloorRows(FLOORS, facilities, PASSAGES, 'ko');

    // Assert
    expect(rows.map((r) => [r.facilityIcons.shown.map((c) => c.kind), r.connectionSummary.kind])).toStrictEqual([
      [['printer'], 'many'],
      [[], 'none'],
      [[], 'single'],
    ]);
  });

  it('lists every room of a floor in code order, never cut', () => {
    // Arrange
    const floors: FloorInfo[] = [
      {
        floor: { ko: '6층', en: '6F' },
        departments: [],
        spaces: ['61110', '61101', '61102', '6B101', '61109'].map(space),
      },
    ];

    // Act
    const [row] = toFloorRows(floors, [], [], 'ko');

    // Assert
    expect(row.rooms.map((r) => r.spaceCd)).toStrictEqual(['61101', '61102', '61109', '61110', '6B101']);
  });

  it('keeps a facility whose floor no room lists out of every row', () => {
    // Act
    const rows = toFloorRows(FLOORS, [facility('printer', '7층')], [], 'ko');

    // Assert
    expect(rows.flatMap((r) => r.facilityChips)).toStrictEqual([]);
    expect(rows.flatMap((r) => r.facts)).toStrictEqual([]);
  });

  it('gives a floor its facility rows, then its passages when there are two or more', () => {
    // Arrange
    const facilities = [facility('printer', '지하1층', 'p1'), facility('cafe', '1층', 'c1')];

    // Act
    const rows = toFloorRows(FLOORS, facilities, PASSAGES, 'ko');

    // Assert
    expect(rows.map((r) => r.facts.map((f) => f.key))).toStrictEqual([['printer', 'connections'], ['cafe'], []]);
  });

  it('reads a building with no floors as no rows', () => {
    // Act & Assert
    expect(toFloorRows([], [], PASSAGES, 'ko')).toStrictEqual([]);
  });
});
