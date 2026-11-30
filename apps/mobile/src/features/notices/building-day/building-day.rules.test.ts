import { describe, expect, it } from 'vitest';
import dummy from './__fixtures__/building-day.json';
import { buildingDaySchema } from './building-day.schema';
import {
  decideBuildingDayPart,
  toBuildingCounts,
  toBuildingDaySections,
  toBuildingEntries,
  toCampusEntries,
} from './building-day.rules';
import type { BuildingDay, BuildingDayItem } from './building-day.types';

const NOW = new Date('2026-12-01T01:00:00Z');
const DAY = buildingDaySchema.parse(dummy.data);

function sectionsOf(items: BuildingDayItem[], buildingName = 'b') {
  return toBuildingDaySections(
    items.map((entry) => ({ item: entry, buildingName })),
    NOW,
  );
}

function item(overrides: Partial<BuildingDayItem> & { id?: string }): BuildingDayItem {
  const { id = 'i1', ...rest } = overrides;
  return {
    notice: { sourceId: 's', articleNo: 1, title: 'n', department: null },
    itemId: id,
    title: `t-${id}`,
    status: 'scheduled',
    start: { date: '2026-12-01', time: '10:00' },
    places: [],
    ...rest,
  };
}

describe('decideBuildingDayPart', () => {
  it.each([
    ['an end alone', { start: undefined, end: { date: '2026-12-01', time: '17:00' } }, 'deadline'],
    ['a date-only start', { start: { date: '2026-12-01' } }, 'allDay'],
    ['a stretch over days', { start: { date: '2026-11-30', time: '18:00' }, end: { date: '2026-12-01', time: '10:00' } }, 'allDay'],
    ['a date-only stretch', { start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }, 'allDay'],
    ['a start with a time', { start: { date: '2026-12-01', time: '09:00' } }, 'timed'],
    ['a same-day range', { start: { date: '2026-12-01', time: '09:00' }, end: { date: '2026-12-01', time: '10:00' } }, 'timed'],
  ] as const)('%s is %s', (_, overrides, part) => {
    // Act & Assert
    expect(decideBuildingDayPart(item(overrides))).toBe(part);
  });
});

describe('toBuildingCounts', () => {
  it('counts the entries of each building, both campuses together', () => {
    // Act
    const counts = toBuildingCounts(DAY);

    // Assert
    expect(Object.fromEntries(counts)).toStrictEqual({ '12': 2, '3': 1, '13': 1, '27': 2, '51': 1 });
  });

  it('is empty for an empty day', () => {
    // Act & Assert
    expect(toBuildingCounts({ date: '2026-12-01', buildings: [] }).size).toBe(0);
  });

  it('adds up a building listed twice', () => {
    // Arrange
    const first = DAY.buildings[0];
    const twice: BuildingDay = { date: DAY.date, buildings: [first, first] };

    // Act
    const counts = toBuildingCounts(twice);

    // Assert
    expect(counts.get('12')).toBe(4);
  });
});

describe('toBuildingEntries', () => {
  it('merges a building listed twice, names each entry for its building, and is empty for one with no entry', () => {
    // Arrange
    const first = DAY.buildings[0];
    const twice: BuildingDay = { date: DAY.date, buildings: [first, first] };

    // Act & Assert
    expect(toBuildingEntries(twice, 12)).toHaveLength(4);
    expect(toBuildingEntries(DAY, 12).every((e) => e.buildingName === '경영관')).toBe(true);
    expect(toBuildingEntries(DAY, 999)).toStrictEqual([]);
  });
});

describe('toCampusEntries', () => {
  it('lists the entries of one campus only, across its buildings', () => {
    // Act
    const hssc = toCampusEntries(DAY, 'hssc').map((e) => [e.buildingName, e.item.itemId]);
    const nsc = toCampusEntries(DAY, 'nsc').map((e) => e.buildingName);

    // Assert
    expect(hssc).toStrictEqual([['경영관', 'i2'], ['경영관', 'i1'], ['법학관', 'i1'], ['수선관', 'i1']]);
    expect(nsc).toStrictEqual(['삼성학술정보관', '삼성학술정보관', '대강당']);
  });

  it('keeps an entry listed under two buildings of the campus once, under the first', () => {
    // Arrange
    const shared = DAY.buildings[0].items[0];
    const day: BuildingDay = {
      date: DAY.date,
      buildings: [
        { building: DAY.buildings[0].building, items: [shared] },
        { building: DAY.buildings[1].building, items: [shared] },
      ],
    };

    // Act
    const entries = toCampusEntries(day, 'hssc');

    // Assert
    expect(entries.map((e) => e.buildingName)).toStrictEqual(['경영관']);
  });

  it('keeps one notice under both campuses, since the campuses are separate lists', () => {
    // Act
    const key = (e: { item: BuildingDayItem }) => `${e.item.notice.sourceId}/${e.item.itemId}`;

    // Assert
    expect(toCampusEntries(DAY, 'hssc').map(key)).toContain('skku-notice05/i1');
    expect(toCampusEntries(DAY, 'nsc').map(key)).toContain('skku-notice05/i1');
  });
});

describe('toBuildingDaySections', () => {
  it('orders all day, deadlines, then timed entries by start, with no filter', () => {
    // Arrange
    const items = [
      item({ id: 'late', start: { date: '2026-12-01', time: '18:00' } }),
      item({ id: 'dl', start: undefined, end: { date: '2026-12-01', time: '17:00' } }),
      item({ id: 'early', start: { date: '2026-12-01', time: '09:00' }, status: 'cancelled' }),
      item({ id: 'all', start: { date: '2026-12-01' } }),
    ];

    // Act
    const sections = sectionsOf(items);

    // Assert
    expect(sections.map((s) => [s.part, s.rows.map((r) => r.key)])).toStrictEqual([
      ['allDay', ['s/1/all']],
      ['deadline', ['s/1/dl']],
      ['timed', ['s/1/early', 's/1/late']],
    ]);
  });

  it('ties on start by the entry key, whatever the input order', () => {
    // Arrange
    const a = item({ id: 'a' });
    const b = item({ id: 'b' });

    // Act
    const keys = (items: BuildingDayItem[]) => sectionsOf(items)[0].rows.map((r) => r.key);

    // Assert
    expect(keys([b, a])).toStrictEqual(keys([a, b]));
  });

  it('leaves out a part with no entry', () => {
    // Act & Assert
    expect(sectionsOf([])).toStrictEqual([]);
    expect(sectionsOf([item({})]).map((s) => s.part)).toStrictEqual(['timed']);
  });

  it('mutes a cancelled or suspended entry and joins every room', () => {
    // Arrange
    const rooms = [
      { text: 'a 1호', name: '1호', mapTarget: null },
      { text: 'a 2호', name: null, mapTarget: null },
    ];
    const items = [
      item({ id: 'c', status: 'cancelled', places: rooms }),
      item({ id: 's', status: 'suspended' }),
      item({ id: 'ok', status: 'rescheduled' }),
    ];

    // Act
    const rows = sectionsOf(items)[0].rows;

    // Assert
    expect(rows.map((r) => [r.key, r.isMuted])).toStrictEqual([
      ['s/1/c', true],
      ['s/1/ok', false],
      ['s/1/s', true],
    ]);
    expect(rows[0].rooms).toBe('1호, a 2호');
    expect(rows[1].rooms).toBeNull();
  });

  it('words the time line of each part', () => {
    // Arrange
    const items = [
      item({ id: 'a', start: { date: '2026-12-01' } }),
      item({ id: 'b', start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }),
      item({ id: 'c', start: undefined, end: { date: '2026-12-01', time: '17:00' } }),
      item({ id: 'd', start: undefined, end: { date: '2026-12-01' } }),
      item({ id: 'e', end: { date: '2026-12-01', time: '12:00' } }),
    ];

    // Act
    const whens = Object.fromEntries(sectionsOf(items).flatMap((s) => s.rows.map((r) => [r.key, r.when.kind])));

    // Assert
    expect(whens).toStrictEqual({ 's/1/a': 'allDay', 's/1/b': 'allDay', 's/1/c': 'deadline', 's/1/d': 'deadline', 's/1/e': 'time' });
  });

  it('words only what the time column cannot hold', () => {
    // Arrange
    const items = [
      item({ id: 'a', start: { date: '2026-12-01' } }),
      item({ id: 'b', start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }),
      item({ id: 'c', start: undefined, end: { date: '2026-12-01', time: '17:00' } }),
      item({ id: 'd', start: undefined, end: { date: '2026-12-01' } }),
      item({ id: 'e', start: { date: '2026-12-01', time: '09:00' }, end: undefined }),
    ];

    // Act
    const rows = Object.fromEntries(sectionsOf(items).flatMap((s) => s.rows.map((r) => [r.key, r.when])));

    // Assert
    expect(rows['s/1/a']).toStrictEqual({ kind: 'allDay', when: null });
    expect(rows['s/1/b']).toMatchObject({ kind: 'allDay', when: { kind: 'range' } });
    expect(rows['s/1/c']).toStrictEqual({ kind: 'deadline', time: '17:00', when: null });
    expect(rows['s/1/d']).toMatchObject({ kind: 'deadline', time: null, when: { kind: 'deadline' } });
    expect(rows['s/1/e']).toStrictEqual({ kind: 'time', start: '09:00', end: null });
  });

  it('shows the time range of a timed entry and the department as the source', () => {
    // Arrange
    const withDepartment = item({
      end: { date: '2026-12-01', time: '12:00' },
      notice: { sourceId: 's', articleNo: 1, title: 'n', department: '경영대학' },
    });

    // Act
    const [row] = sectionsOf([withDepartment])[0].rows;

    // Assert
    expect(row.when).toStrictEqual({ kind: 'time', start: '10:00', end: '12:00' });
    expect(row.department).toBe('경영대학');
  });
});

describe('toBuildingDaySections: a place named for the building', () => {
  const roomsOf = (skkuId: number) =>
    toBuildingDaySections(toBuildingEntries(DAY, skkuId), NOW).flatMap((s) => s.rows.map((r) => r.rooms));

  it.each([
    ['법학관', 3],
    ['수선관', 13],
    ['대강당', 51],
  ])('leaves no room line for %s', (_, skkuId) => {
    // Act & Assert
    expect(roomsOf(skkuId)).toStrictEqual([null]);
  });

  it('keeps a room of 삼성학술정보관 and drops its building-named place', () => {
    // Act & Assert
    expect(roomsOf(27)).toStrictEqual(['48B108호', null]);
  });

  it('keeps the rooms of 경영관', () => {
    // Act & Assert
    expect(roomsOf(12)).toStrictEqual(['33101호, 33102호', '33203호']);
  });

  it('de-duplicates what is left and keeps a place with no name', () => {
    // Arrange
    const places = [
      { text: 'a', name: '1호', mapTarget: null },
      { text: 'b', name: '1호', mapTarget: null },
      { text: 'c 별관', name: null, mapTarget: null },
      { text: 'x', name: 'c', mapTarget: null },
    ];

    // Act
    const [row] = sectionsOf([item({ places })], 'c')[0].rows;

    // Assert
    expect(row.rooms).toBe('1호, c 별관');
  });
});
