import { describe, expect, it } from 'vitest';
import { authStore } from '@skkuverse/shared';
import dummy from './__fixtures__/building-week.dummy.json';
import live from './__fixtures__/building-week.json';
import { buildingWeekSchema } from './building-week.schema';
import {
  decideBuildingWeekPart,
  decideBuildingWeekPhase,
  isBuildingWeekFailed,
  toBuildingCalendarDays,
  toBuildingCounts,
  toBuildingEntries,
  toBuildingWeekAccess,
  toBuildingWeekRows,
  toCalendarMeta,
  toCampusBuildings,
  toNearestPicks,
} from './building-week.rules';
import type { BuildingWeek, BuildingWeekAccess, BuildingWeekItem, BuildingWeekOccurrence } from './building-week.types';

const at = (iso: string) => new Date(`${iso}+09:00`);
const NOW = at('2026-12-01T10:30:00');
const WEEK = buildingWeekSchema.parse(dummy.data);

function item(id: string, occurrences: BuildingWeekOccurrence[], overrides: Partial<BuildingWeekItem> = {}): BuildingWeekItem {
  return {
    notice: { sourceId: 's', articleNo: 1, title: 'n', department: null },
    itemId: id,
    title: `t-${id}`,
    status: 'scheduled',
    places: [],
    occurrences,
    ...overrides,
  };
}

const entriesOf = (items: BuildingWeekItem[], buildingName = 'b', buildingCode: string | null = null) =>
  items.map((i) => ({ item: i, buildingName, buildingCode }));
const keysAt = (items: BuildingWeekItem[], now: Date) => toBuildingWeekRows(entriesOf(items), now).map((r) => r.key);

const timed = (date: string, from: string, to?: string): BuildingWeekOccurrence => ({
  start: { date, time: from },
  ...(to === undefined ? {} : { end: { date, time: to } }),
});

describe('decideBuildingWeekPhase: now injected', () => {
  const morning = timed('2026-12-01', '10:00', '12:00');

  it.each([
    ['one minute before the start', '2026-12-01T09:59:00', 'upcoming'],
    ['at the start', '2026-12-01T10:00:00', 'ongoing'],
    ['one minute before the end', '2026-12-01T11:59:00', 'ongoing'],
    ['at the end', '2026-12-01T12:00:00', 'past'],
    ['the day after', '2026-12-02T00:00:00', 'past'],
    ['the day before', '2026-11-30T23:59:00', 'upcoming'],
  ] as const)('%s is %s', (_, now, phase) => {
    // Act & Assert
    expect(decideBuildingWeekPhase(morning, at(now))).toBe(phase);
  });

  it('reads an all-day entry as under way all that day, and a range as under way through its end', () => {
    // Act & Assert
    expect(decideBuildingWeekPhase({ start: { date: '2026-12-01' } }, at('2026-12-01T23:00:00'))).toBe('ongoing');
    expect(decideBuildingWeekPhase({ start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }, NOW)).toBe('ongoing');
    expect(decideBuildingWeekPhase({ start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }, at('2026-12-05T00:00:00'))).toBe('past');
  });

  it('never reads a deadline as under way', () => {
    // Arrange
    const deadline = { end: { date: '2026-12-01' } };

    // Act & Assert
    expect(decideBuildingWeekPhase(deadline, NOW)).toBe('upcoming');
    expect(decideBuildingWeekPhase({ end: { date: '2026-12-01', time: '17:00' } }, at('2026-12-01T17:00:00'))).toBe('past');
  });
});

describe('decideBuildingWeekPart', () => {
  it.each([
    ['an end alone', { end: { date: '2026-12-01', time: '17:00' } }, 'deadline'],
    ['a date-only start', { start: { date: '2026-12-01' } }, 'allDay'],
    ['a date-only range', { start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }, 'allDay'],
    ['a stretch over days', { start: { date: '2026-12-01', time: '18:00' }, end: { date: '2026-12-02', time: '10:00' } }, 'allDay'],
    ['a start with a time', { start: { date: '2026-12-01', time: '09:00' } }, 'timed'],
  ] as const)('%s is %s', (_, occurrence, part) => {
    // Act & Assert
    expect(decideBuildingWeekPart(occurrence)).toBe(part);
  });
});

describe('next occurrence', () => {
  const repeat = item('r', [timed('2026-12-01', '10:00', '12:00'), timed('2026-12-03', '10:00', '12:00'), timed('2026-12-07', '10:00', '12:00')]);
  const pickAt = (now: Date) => toNearestPicks(entriesOf([repeat]), now)[0];

  it('picks the one under way and counts the sessions after it', () => {
    // Act
    const picked = pickAt(at('2026-12-01T11:00:00'));

    // Assert
    expect([picked.phase, picked.occurrence.start?.date, picked.moreSessions]).toStrictEqual(['ongoing', '2026-12-01', 2]);
  });

  it('moves to the next session once the first is over', () => {
    // Act
    const picked = pickAt(at('2026-12-01T13:00:00'));

    // Assert
    expect([picked.phase, picked.occurrence.start?.date, picked.moreSessions]).toStrictEqual(['upcoming', '2026-12-03', 1]);
  });

  it('has no more sessions at the last one', () => {
    // Act
    const picked = pickAt(at('2026-12-05T09:00:00'));

    // Assert
    expect([picked.occurrence.start?.date, picked.moreSessions]).toStrictEqual(['2026-12-07', 0]);
  });

  it('keeps the last occurrence of an item that is all over, as a past one', () => {
    // Act
    const picked = pickAt(at('2026-12-08T09:00:00'));

    // Assert
    expect([picked.phase, picked.occurrence.start?.date, picked.moreSessions]).toStrictEqual(['past', '2026-12-07', 0]);
  });
});

describe('nearest-first order', () => {
  it('puts what is under way first, then the upcoming by start, and what is over last, muted', () => {
    // Arrange
    const items = [
      item('late', [timed('2026-12-03', '09:00')]),
      item('over', [timed('2026-12-01', '08:00', '09:00')]),
      item('soon', [timed('2026-12-01', '14:00')]),
      item('live', [timed('2026-12-01', '10:00', '12:00')]),
    ];

    // Act
    const rows = toBuildingWeekRows(entriesOf(items), NOW);

    // Assert
    expect(rows.map((r) => [r.key, r.isMuted])).toStrictEqual([
      ['s/1/live', false],
      ['s/1/soon', false],
      ['s/1/late', false],
      ['s/1/over', true],
    ]);
  });

  it('puts all day before a deadline before a timed entry on the same start, whatever the input order', () => {
    // Arrange
    const allDay = item('a', [{ start: { date: '2026-12-02' } }]);
    const deadline = item('d', [{ end: { date: '2026-12-02', time: '00:00' } }]);
    const early = item('t', [timed('2026-12-02', '00:00')]);

    // Act & Assert
    expect(keysAt([early, deadline, allDay], NOW)).toStrictEqual(['s/1/a', 's/1/d', 's/1/t']);
    expect(keysAt([allDay, early, deadline], NOW)).toStrictEqual(['s/1/a', 's/1/d', 's/1/t']);
  });

  it('places a deadline by its end, so it sorts at the moment it falls due', () => {
    // Arrange
    const items = [item('t', [timed('2026-12-02', '12:00')]), item('d', [{ end: { date: '2026-12-02', time: '17:00' } }])];

    // Act & Assert
    expect(keysAt(items, NOW)).toStrictEqual(['s/1/t', 's/1/d']);
  });

  it('puts an all-day entry under way before a timed one under way', () => {
    // Arrange
    const items = [item('t', [timed('2026-12-01', '10:00', '12:00')]), item('x', [{ start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }])];

    // Act & Assert
    expect(keysAt(items, NOW)).toStrictEqual(['s/1/x', 's/1/t']);
  });

  it('mutes a cancelled or suspended item, over or not', () => {
    // Arrange
    const items = [item('c', [timed('2026-12-01', '14:00')], { status: 'cancelled' }), item('s', [timed('2026-12-01', '15:00')], { status: 'suspended' })];

    // Act
    const rows = toBuildingWeekRows(entriesOf(items), NOW);

    // Assert
    expect(rows.map((r) => r.isMuted)).toStrictEqual([true, true]);
  });
});

describe('the time column', () => {
  const whenOf = (id: string, now = NOW) => {
    const row = toBuildingWeekRows(
      WEEK.buildings.flatMap((g) => g.items.map((i) => ({ item: i, buildingName: g.building.name, buildingCode: g.building.code }))),
      now,
    ).find((r) => r.key.endsWith(id));
    return row?.when;
  };

  it('names today, tomorrow and a weekday, with the time', () => {
    // Act & Assert
    expect(whenOf('i2')).toStrictEqual({ kind: 'time', time: '10:00', day: { kind: 'today' } });
    expect(whenOf('228961/i1')).toStrictEqual({ kind: 'time', time: '15:00', day: { kind: 'tomorrow' } });
    expect(whenOf('228970/i1')).toStrictEqual({ kind: 'time', time: '16:00', day: { kind: 'weekday', weekday: 5 } });
  });

  it('reads a deadline by its end and a range by its last day', () => {
    // Act & Assert
    expect(whenOf('227339/i1')).toStrictEqual({ kind: 'deadline', time: '17:00', day: { kind: 'today' } });
    expect(whenOf('130168958377999/i1')).toStrictEqual({ kind: 'until', month: 12, day: 4, startDay: null });
  });

  it('names the start day of a range that has not begun', () => {
    // Act & Assert
    expect(whenOf('130168958377999/i1', at('2026-11-26T10:00:00'))).toStrictEqual({
      kind: 'until',
      month: 12,
      day: 4,
      startDay: { kind: 'weekday', weekday: 6 },
    });
  });

  it('reads an all-day entry by its day', () => {
    // Arrange
    const rows = toBuildingWeekRows(entriesOf([item('a', [{ start: { date: '2026-12-02' } }])]), NOW);

    // Assert
    expect(rows[0].when).toStrictEqual({ kind: 'allDay', day: { kind: 'tomorrow' } });
  });

  it('marks today’s rows and counts the sessions after the one shown', () => {
    // Arrange
    const rows = toBuildingWeekRows(toBuildingEntries(WEEK, 27), NOW);

    // Act
    const summary = rows.map((r) => [r.title, r.isToday, r.moreSessions]);

    // Assert
    expect(summary).toStrictEqual([
      ['채용설명회', true, 0],
      ['LLM 에이전트 실습 특강', true, 0],
      ['기말 대비 튜터링', false, 1],
    ]);
  });
});

describe('the day of the month of a row', () => {
  const dayOf = (occurrence: BuildingWeekOccurrence, now = NOW) =>
    toBuildingWeekRows(entriesOf([item('a', [occurrence])]), now)[0].dayOfMonth;

  it('reads the day of the start for a timed or an all-day entry', () => {
    // Act & Assert
    expect(dayOf(timed('2026-12-03', '16:00'))).toBe(3);
    expect(dayOf({ start: { date: '2026-12-09' } })).toBe(9);
  });

  it('reads the day of the end for a deadline', () => {
    // Act & Assert
    expect(dayOf({ end: { date: '2026-12-07', time: '17:00' } })).toBe(7);
  });

  it('reads today for a range that is under way, and the start for one that has not begun', () => {
    // Arrange
    const range: BuildingWeekOccurrence = { start: { date: '2026-11-28' }, end: { date: '2026-12-04' } };

    // Act & Assert
    expect(dayOf(range)).toBe(1);
    expect(dayOf(range, at('2026-11-26T10:00:00'))).toBe(28);
  });
});

describe('toBuildingCalendarDays', () => {
  const daysOf = (items: BuildingWeekItem[], now = NOW) => toBuildingCalendarDays(entriesOf(items), now);

  it('groups every occurrence under its own day, in date order, a repeated item under each day', () => {
    // Arrange
    const items = [
      item('late', [timed('2026-12-04', '09:00')]),
      item('repeat', [timed('2026-12-02', '13:00'), timed('2026-12-04', '14:00')]),
      item('early', [timed('2026-12-01', '16:00')]),
    ];

    // Act
    const days = daysOf(items);

    // Assert
    expect(days.map((d) => [d.date, d.rows.map((r) => r.key)])).toStrictEqual([
      ['2026-12-01', ['s/1/early/0']],
      ['2026-12-02', ['s/1/repeat/0']],
      ['2026-12-04', ['s/1/late/0', 's/1/repeat/1']],
    ]);
  });

  it('reads the month, the day and the weekday of each group in Seoul', () => {
    // Act
    const [day] = daysOf([item('a', [timed('2026-12-09', '10:00')])]);

    // Assert
    expect([day.month, day.dayOfMonth, day.weekday]).toStrictEqual([12, 9, 3]);
  });

  it('orders a day by time, with all day first and a deadline at its end', () => {
    // Arrange
    const items = [
      item('timed', [timed('2026-12-03', '15:00')]),
      item('due', [{ end: { date: '2026-12-03', time: '17:00' } }]),
      item('all', [{ start: { date: '2026-12-03' } }]),
      item('morning', [timed('2026-12-03', '09:00')]),
    ];

    // Act
    const [day] = daysOf(items);

    // Assert
    expect(day.rows.map((r) => r.title)).toStrictEqual(['t-all', 't-morning', 't-timed', 't-due']);
  });

  it('puts a range that is under way on today, and a deadline on its end day', () => {
    // Arrange
    const items = [
      item('range', [{ start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }]),
      item('due', [{ end: { date: '2026-12-05', time: '17:00' } }]),
    ];

    // Act
    const days = daysOf(items);

    // Assert
    expect(days.map((d) => [d.date, d.rows.map((r) => r.title)])).toStrictEqual([
      ['2026-12-01', ['t-range']],
      ['2026-12-05', ['t-due']],
    ]);
  });

  it('shows each session on its own, never as a count of the sessions after it', () => {
    // Act
    const days = daysOf([item('repeat', [timed('2026-12-02', '13:00'), timed('2026-12-03', '13:00')])]);

    // Assert
    expect(days.flatMap((d) => d.rows.map((r) => r.moreSessions))).toStrictEqual([0, 0]);
  });

  it('keeps a session that is over, muted, on its own day', () => {
    // Act
    const [day] = daysOf([item('done', [timed('2026-12-01', '08:00', '09:00')])]);

    // Assert
    expect(day.rows.map((r) => [r.dayOfMonth, r.isMuted])).toStrictEqual([[1, true]]);
  });

  it('has no day for no entry', () => {
    // Act & Assert
    expect(daysOf([])).toStrictEqual([]);
  });
});

describe('toCalendarMeta', () => {
  it('joins the parts a row has with a middle dot, in order', () => {
    // Act & Assert
    expect(toCalendarMeta(['15:00', '61901', '+2 more'])).toBe('15:00 · 61901 · +2 more');
  });

  it('leaves no gap for a part a row lacks', () => {
    // Act & Assert
    expect(toCalendarMeta([null, '61901', null])).toBe('61901');
    expect(toCalendarMeta(['15:00', '', null])).toBe('15:00');
  });

  it('has no line when no part is there', () => {
    // Act & Assert
    expect(toCalendarMeta([null, ''])).toBeNull();
  });
});

describe('toBuildingCounts', () => {
  it('counts the items of each building for the week, both campuses together', () => {
    // Act
    const counts = toBuildingCounts(WEEK);

    // Assert
    expect(Object.fromEntries(counts)).toStrictEqual({ '27': 3, '12': 2, '3': 2, '11': 1, '51': 1, '13': 1, '31': 1 });
  });

  it('is empty for an empty week', () => {
    // Act & Assert
    expect(toBuildingCounts({ from: 'a', to: 'b', buildings: [] }).size).toBe(0);
  });

  it('counts a building listed twice once for each item', () => {
    // Arrange
    const first = WEEK.buildings[1];
    const twice: BuildingWeek = { ...WEEK, buildings: [first, first, { ...first, items: [first.items[0]] }] };

    // Act & Assert
    expect(toBuildingCounts(twice).get('12')).toBe(2);
    expect(toBuildingEntries(twice, 12)).toHaveLength(2);
    expect(toBuildingEntries(WEEK, 999)).toStrictEqual([]);
  });
});

describe('toCampusBuildings', () => {
  it('orders by item count, then by the nearer item', () => {
    // Act
    const hssc = toCampusBuildings(WEEK, 'hssc', NOW).map((b) => b.skkuId);
    const nsc = toCampusBuildings(WEEK, 'nsc', NOW).map((b) => b.skkuId);

    // Assert
    expect(hssc).toStrictEqual([12, 3, 13, 11]);
    expect(nsc).toStrictEqual([27, 51, 31]);
  });

  it('holds each building’s rows, the same rows its own sheet lists, nearest first', () => {
    // Act
    const buildings = toCampusBuildings(WEEK, 'hssc', NOW);

    // Assert
    expect(buildings.map((b) => [b.name, b.count, b.rows.map((r) => r.title), b.moreCount])).toStrictEqual([
      ['경영관', 2, ['겨울 진로 캠프', '채용설명회'], 0],
      ['법학관', 2, ['심사결과 보고서 제출 마감', '로스쿨 진학 설명회'], 0],
      ['수선관', 1, ['졸업작품전'], 0],
      ['다산경제관', 1, ['동문 초청 특강'], 0],
    ]);
    expect(buildings[0].rows).toStrictEqual(toBuildingWeekRows(toBuildingEntries(WEEK, 12), NOW));
  });

  it('shows the first three and counts the rest', () => {
    // Arrange
    const items = [1, 2, 3, 4, 5].map((n) => item(`i${n}`, [timed('2026-12-02', `0${n}:00`)]));
    const week: BuildingWeek = {
      ...WEEK,
      buildings: [{ building: { skkuId: 7, name: '큰관', code: null, campus: 'hssc' }, items }],
    };

    // Act
    const [building] = toCampusBuildings(week, 'hssc', NOW);

    // Assert
    expect(building.count).toBe(5);
    expect(building.rows.map((r) => r.key)).toStrictEqual(['s/1/i1', 's/1/i2', 's/1/i3']);
    expect(building.moreCount).toBe(2);
  });

  it('has no more at three and none at fewer', () => {
    // Arrange
    const make = (n: number): BuildingWeek => ({
      ...WEEK,
      buildings: [
        {
          building: { skkuId: 7, name: '큰관', code: null, campus: 'hssc' },
          items: Array.from({ length: n }, (_, i) => item(`i${i}`, [timed('2026-12-02', '09:00')])),
        },
      ],
    });

    // Act & Assert
    expect(toCampusBuildings(make(3), 'hssc', NOW)[0].moreCount).toBe(0);
    expect(toCampusBuildings(make(4), 'hssc', NOW)[0].moreCount).toBe(1);
    expect(toCampusBuildings(make(1), 'hssc', NOW)[0].rows).toHaveLength(1);
  });

  it('keeps the building’s name off the room line, and drops a place named for it', () => {
    // Act
    const rooms = toCampusBuildings(WEEK, 'nsc', NOW).flatMap((b) => b.rows.map((r) => [b.name, r.rooms]));

    // Assert
    expect(rooms.some(([name, room]) => room !== null && room.includes(name as string))).toBe(false);
    expect(rooms[0]).toStrictEqual(['삼성학술정보관', '48B108호']);
  });

  it('keeps the same order when the window moves, by the nearest item', () => {
    // Act
    const nsc = toCampusBuildings(WEEK, 'nsc', at('2026-12-02T09:00:00')).map((b) => b.skkuId);

    // Assert
    expect(nsc).toStrictEqual([27, 31, 51]);
  });

  it('is empty for a campus with no entry', () => {
    // Act & Assert
    expect(toCampusBuildings({ ...WEEK, buildings: [] }, 'nsc', NOW)).toStrictEqual([]);
  });
});

describe('the room line: a place named for the building', () => {
  const roomsOf = (skkuId: number) => toBuildingWeekRows(toBuildingEntries(WEEK, skkuId), NOW).map((r) => r.rooms);

  it('drops the building-named place of 법학관 and keeps its room', () => {
    // Act & Assert
    expect(roomsOf(3)).toStrictEqual([null, 'B101호']);
  });

  it.each([
    ['수선관', 13],
    ['대강당', 51],
    ['의학관', 31],
  ])('leaves no room line for %s', (_, skkuId) => {
    // Act & Assert
    expect(roomsOf(skkuId)).toStrictEqual([null]);
  });

  it('keeps a room of 삼성학술정보관 and drops its building-named place', () => {
    // Act & Assert
    expect(roomsOf(27)).toStrictEqual(['48B108호', null, null]);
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
    const [row] = toBuildingWeekRows(entriesOf([item('p', [timed('2026-12-01', '14:00')], { places })], 'c'), NOW);

    // Assert
    expect(row.rooms).toBe('1호, c 별관');
  });
});

describe('the room line against the live shape: a place named as its building and its room code', () => {
  const LIVE = buildingWeekSchema.parse(live.data);
  const roomsOf = (skkuId: number) => toBuildingWeekRows(toBuildingEntries(LIVE, skkuId), NOW).map((r) => [r.title, r.rooms]);

  it('cuts the building’s name off a room, so the line reads the room code', () => {
    // Act
    const rooms = roomsOf(12).map(([, room]) => room);

    // Assert
    expect(rooms).toContain('33101, 33102');
    expect(rooms.every((room) => room === null || !room.includes('경영관'))).toBe(true);
  });

  it('hides a place that is the building itself, by its number or as a facility, and keeps a room beside it', () => {
    // Act & Assert
    expect(roomsOf(27).map(([, room]) => room).sort()).toStrictEqual(['48B108', null]);
    expect(roomsOf(64).map(([, room]) => room)).toStrictEqual([null]);
    expect(roomsOf(3).map(([, room]) => room)).toStrictEqual([null]);
  });

  it('reads a live-shaped name by hand: "국제관 9B315" in 국제관 is 9B315, and "국제관 9" is the building', () => {
    // Arrange
    const places = [
      { text: '국제관 지하 3층 9B315', name: '국제관 9B315', mapTarget: null },
      { text: '국제관', name: '국제관 9', mapTarget: null },
      { text: '국제관', name: '국제관', mapTarget: null },
    ];
    const entry = { item: item('p', [timed('2026-12-01', '14:00')], { places }), buildingName: '국제관', buildingCode: '9' };

    // Act
    const [row] = toBuildingWeekRows([entry], NOW);

    // Assert
    expect(row.rooms).toBe('9B315');
  });

  it('keeps a name that does not begin with the building’s name as it is', () => {
    // Arrange
    const places = [{ text: 'x', name: '제2공학관 27동 27101', mapTarget: null }];
    const entry = { item: item('p', [timed('2026-12-01', '14:00')], { places }), buildingName: '제2공학관27동', buildingCode: '27' };

    // Act
    const [row] = toBuildingWeekRows([entry], NOW);

    // Assert
    expect(row.rooms).toBe('제2공학관 27동 27101');
  });
});

describe('toBuildingWeekAccess', () => {
  const user = { uid: 'u1', email: null, displayName: null, photoURL: null, isAnonymous: true };
  const cases: { when: string; act: () => void; access: BuildingWeekAccess }[] = [
    { when: 'before the launch knows the user', act: () => {}, access: 'pending' },
    { when: 'once the launch finds no user', act: () => authStore.getState().setUnauthenticated(), access: 'signedOut' },
    { when: 'once the launch fails', act: () => authStore.getState().setError('failed'), access: 'signedOut' },
    { when: 'once an anonymous user is signed in', act: () => authStore.getState().setAuthenticated(user), access: 'signedIn' },
  ];

  it.each(cases)('$when, the user is $access', ({ act, access }) => {
    // Arrange
    authStore.setState(authStore.getInitialState(), true);

    // Act
    act();

    // Assert
    expect(toBuildingWeekAccess(authStore.getState())).toBe(access);
  });
});

describe('isBuildingWeekFailed', () => {
  const cases: { access: BuildingWeekAccess; isQueryError: boolean; isFailed: boolean }[] = [
    { access: 'signedOut', isQueryError: false, isFailed: true },
    { access: 'pending', isQueryError: false, isFailed: false },
    { access: 'signedIn', isQueryError: false, isFailed: false },
    { access: 'signedIn', isQueryError: true, isFailed: true },
  ];

  it.each(cases)('$access with a query error $isQueryError: failed $isFailed', ({ access, isQueryError, isFailed }) => {
    // Act & Assert
    expect(isBuildingWeekFailed(access, isQueryError)).toBe(isFailed);
  });
});
