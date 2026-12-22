import { describe, expect, it } from 'vitest';
import {
  NO_BOARD_FILTERS,
  applyBoardFilters,
  toBoardRows,
  toDateOptions,
  toFilterLabels,
  toFilterSheet,
  toHistoryRows,
  uniqueById,
  withFilterPick,
} from './board.rules';
import type { TaxiBoardFilters, TaxiPost } from './taxi.types';

const kst = (month: number, day: number, hour: number, minute: number) => Date.UTC(2026, month - 1, day, hour - 9, minute);
const NOW = kst(12, 22, 12, 0);

function post(id: string, overrides: Partial<TaxiPost> = {}): TaxiPost {
  return {
    id,
    authorUid: 'author',
    authorTag: 'abc#1',
    from: { group: 'hssc', detail: '정문' },
    to: { group: 'nsc', detail: '정문' },
    departAt: NOW + 3_600_000,
    note: '',
    participantUids: ['author'],
    participants: [{ uid: 'author', tag: 'abc#1' }],
    closedByAuthor: false,
    commentCount: 0,
    ...overrides,
  };
}

const filters = (overrides: Partial<TaxiBoardFilters>): TaxiBoardFilters => ({ ...NO_BOARD_FILTERS, ...overrides });
const ids = (list: readonly TaxiPost[]) => list.map((p) => p.id);

describe('applyBoardFilters', () => {
  const upcoming = post('up');
  const past = post('past', { departAt: NOW - 3_600_000 });
  const full = post('full', { participantUids: ['a', 'b', 'c', 'd'] });
  const closed = post('closed', { closedByAuthor: true });
  const pastOpen = post('pastOpen', { departAt: NOW - 1 });
  const all = [upcoming, past, full, closed, pastOpen];

  it('keeps everything with no filter', () => {
    expect(ids(applyBoardFilters(all, NO_BOARD_FILTERS, NOW))).toEqual(ids(all));
  });

  it('hides past posts', () => {
    expect(ids(applyBoardFilters(all, filters({ hidePast: true }), NOW))).toEqual(['up', 'full', 'closed']);
  });

  it('keeps recruiting posts only, past or complete excluded', () => {
    expect(ids(applyBoardFilters(all, filters({ recruitingOnly: true }), NOW))).toEqual(['up']);
  });

  it('keeps a post that departs exactly now as upcoming', () => {
    expect(ids(applyBoardFilters([post('edge', { departAt: NOW })], filters({ hidePast: true }), NOW))).toEqual(['edge']);
  });

  it('filters by the departure group and by the arrival group, never by the detail', () => {
    const list = [
      post('a'),
      post('b', { from: { group: 'nsc', detail: '정문' }, to: { group: 'hssc', detail: '정문' } }),
      post('c', { to: { group: 'hyehwa-station', detail: '4번 출구' } }),
      post('d', { from: { group: 'hssc', detail: '후문' }, to: { group: 'hyehwa-station', detail: '1번 출구' } }),
    ];
    expect(ids(applyBoardFilters(list, filters({ fromGroup: 'nsc' }), NOW))).toEqual(['b']);
    expect(ids(applyBoardFilters(list, filters({ toGroup: 'hyehwa-station' }), NOW))).toEqual(['c', 'd']);
    expect(ids(applyBoardFilters(list, filters({ fromGroup: 'hssc', toGroup: 'nsc' }), NOW))).toEqual(['a']);
    expect(ids(applyBoardFilters(list, filters({ fromGroup: 'other' }), NOW))).toEqual([]);
  });

  it('matches the KST date of the departure, where UTC is still the day before', () => {
    const list = [post('night', { departAt: kst(12, 23, 23, 50) }), post('dawn', { departAt: kst(12, 24, 0, 20) })];
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-23' }), NOW))).toEqual(['night']);
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-24' }), NOW))).toEqual(['dawn']);
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-25' }), NOW))).toEqual([]);
  });

  it('combines the date with a place filter', () => {
    const list = [post('a', { departAt: kst(12, 23, 8, 0) }), post('b', { departAt: kst(12, 24, 8, 0) }), post('c', { departAt: kst(12, 23, 9, 0), from: { group: 'nsc', detail: '정문' } })];
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-23', fromGroup: 'hssc' }), NOW))).toEqual(['a']);
  });
});

describe('toBoardRows', () => {
  it('lists upcoming ascending then past descending, each under a header', () => {
    const rows = toBoardRows(
      [
        post('p-old', { departAt: NOW - 7_200_000 }),
        post('u-late', { departAt: NOW + 9_000_000 }),
        post('p-new', { departAt: NOW - 3_600_000 }),
        post('u-soon', { departAt: NOW + 600_000 }),
      ],
      NO_BOARD_FILTERS,
      NOW,
    );
    expect(rows.map((r) => r.id)).toEqual(['header:upcoming', 'u-soon', 'u-late', 'header:past', 'p-new', 'p-old']);
  });

  it('breaks a departAt tie on the id and drops an empty section’s header', () => {
    const rows = toBoardRows([post('b'), post('a')], NO_BOARD_FILTERS, NOW);
    expect(rows.map((r) => r.id)).toEqual(['header:upcoming', 'a', 'b']);
  });

  it('shows a post once when both queries returned it', () => {
    expect(toBoardRows([post('x'), post('x')], NO_BOARD_FILTERS, NOW).filter((r) => r.kind === 'post')).toHaveLength(1);
  });

  it('files a post under past once the clock passes its departure, without a refetch', () => {
    const p = post('x', { departAt: NOW + 1000 });
    expect(toBoardRows([p], NO_BOARD_FILTERS, NOW)[0]).toMatchObject({ id: 'header:upcoming' });
    expect(toBoardRows([p], NO_BOARD_FILTERS, NOW + 1001)[0]).toMatchObject({ id: 'header:past' });
  });
});

describe('toHistoryRows', () => {
  it('puts every upcoming pool first ascending, then the past descending', () => {
    const rows = toHistoryRows(
      [post('p1', { departAt: NOW - 100 }), post('u2', { departAt: NOW + 2000 }), post('p2', { departAt: NOW - 200 }), post('u1', { departAt: NOW + 1000 })],
      NOW,
    );
    expect(rows.map((r) => r.id)).toEqual(['header:upcoming', 'u1', 'u2', 'header:past', 'p1', 'p2']);
  });
});

describe('toDateOptions', () => {
  it('lists the distinct KST dates of the posts ascending', () => {
    const list = [
      post('a', { departAt: kst(12, 24, 8, 0) }),
      post('b', { departAt: kst(12, 23, 8, 0) }),
      post('c', { departAt: kst(12, 23, 9, 0) }),
      post('d', { departAt: kst(12, 25, 0, 10) }),
    ];
    expect(toDateOptions(list)).toEqual([
      { value: '2026-12-23', label: '12/23(수)' },
      { value: '2026-12-24', label: '12/24(목)' },
      { value: '2026-12-25', label: '12/25(금)' },
    ]);
  });
});

describe('the filter sheets', () => {
  const dates = [{ value: '2026-12-24', label: '12/24(목)' }];

  it('lists the five places for either side and the posts’ dates for the date', () => {
    expect(toFilterSheet('to', filters({ toGroup: 'nsc' }), dates)).toEqual({
      title: '도착지',
      selected: 'nsc',
      options: [
        { value: 'hssc', label: '인사캠' },
        { value: 'nsc', label: '자과캠' },
        { value: 'hyehwa-station', label: '혜화역' },
        { value: 'skku-station', label: '성균관대역' },
        { value: 'other', label: '기타' },
      ],
    });
    expect(toFilterSheet('date', NO_BOARD_FILTERS, dates)).toEqual({ title: '날짜', selected: null, options: dates });
  });

  it('sets one filter per pick and clears it on 전체', () => {
    const picked = withFilterPick(NO_BOARD_FILTERS, 'from', 'hyehwa-station');
    expect(picked).toEqual(filters({ fromGroup: 'hyehwa-station' }));
    expect(withFilterPick(picked, 'to', 'hssc')).toEqual(filters({ fromGroup: 'hyehwa-station', toGroup: 'hssc' }));
    expect(withFilterPick(picked, 'from', null)).toEqual(NO_BOARD_FILTERS);
    expect(withFilterPick(picked, 'date', '2026-12-24')).toEqual(filters({ fromGroup: 'hyehwa-station', dateKey: '2026-12-24' }));
  });
});

describe('toFilterLabels', () => {
  it('names each dropdown while it is unset', () => {
    expect(toFilterLabels(NO_BOARD_FILTERS)).toEqual({ from: '출발지', to: '도착지', date: '날짜' });
  });

  it('shows the picked value once set', () => {
    expect(toFilterLabels(filters({ fromGroup: 'hssc', toGroup: 'hyehwa-station', dateKey: '2026-12-24' }))).toEqual({
      from: '인사캠 출발',
      to: '혜화역 도착',
      date: '12/24(목)',
    });
  });
});

describe('uniqueById', () => {
  it('keeps the first of each id', () => {
    expect(uniqueById([post('a', { note: 'first' }), post('a', { note: 'second' })])[0]?.note).toBe('first');
  });
});
