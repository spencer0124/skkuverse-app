import { describe, expect, it } from 'vitest';
import { NO_BOARD_FILTERS, applyBoardFilters, hasActiveFilter, toBoardRows, toFilterOptions, toHistoryRows, uniqueById } from './board.rules';
import type { TaxiBoardFilters, TaxiPost } from './taxi.types';

const kst = (month: number, day: number, hour: number, minute: number) => Date.UTC(2026, month - 1, day, hour - 9, minute);
const NOW = kst(12, 22, 12, 0);

function post(id: string, overrides: Partial<TaxiPost> = {}): TaxiPost {
  return {
    id,
    authorUid: 'author',
    authorTag: 'abc#1',
    route: 'hssc_to_nsc',
    place: { id: 'gate', label: '정문' },
    departFrom: NOW + 3_600_000,
    departTo: NOW + 4_200_000,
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
  const past = post('past', { departFrom: NOW - 7_200_000, departTo: NOW - 3_600_000 });
  const full = post('full', { participantUids: ['a', 'b', 'c', 'd'] });
  const closed = post('closed', { closedByAuthor: true });
  const pastOpen = post('pastOpen', { departTo: NOW - 1 });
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

  it('keeps a post that ends exactly now as upcoming', () => {
    expect(ids(applyBoardFilters([post('edge', { departTo: NOW })], filters({ hidePast: true }), NOW))).toEqual(['edge']);
  });

  it('filters by route and by spot label', () => {
    const list = [post('a'), post('b', { route: 'nsc_to_hssc' }), post('c', { place: { id: null, label: '편의점 앞' } })];
    expect(ids(applyBoardFilters(list, filters({ route: 'nsc_to_hssc' }), NOW))).toEqual(['b']);
    expect(ids(applyBoardFilters(list, filters({ placeLabel: '편의점 앞' }), NOW))).toEqual(['c']);
  });

  it('matches a KST date against the whole range, midnight included', () => {
    const overnight = post('night', { departFrom: kst(12, 23, 23, 30), departTo: kst(12, 24, 0, 20) });
    const list = [overnight, post('day', { departFrom: kst(12, 23, 8, 0), departTo: kst(12, 23, 9, 0) })];
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-24' }), NOW))).toEqual(['night']);
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-23' }), NOW))).toEqual(['night', 'day']);
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-25' }), NOW))).toEqual([]);
  });

  it('knows when a narrowing filter is on, and that the two toggles are not one', () => {
    expect(hasActiveFilter(NO_BOARD_FILTERS)).toBe(false);
    expect(hasActiveFilter(filters({ hidePast: true, recruitingOnly: true }))).toBe(false);
    expect(hasActiveFilter(filters({ route: 'hssc_to_nsc' }))).toBe(true);
  });
});

describe('toBoardRows', () => {
  it('lists upcoming ascending then past descending, each under a header', () => {
    const rows = toBoardRows(
      [
        post('p-old', { departTo: NOW - 7_200_000 }),
        post('u-late', { departTo: NOW + 9_000_000 }),
        post('p-new', { departTo: NOW - 3_600_000 }),
        post('u-soon', { departTo: NOW + 600_000 }),
      ],
      NO_BOARD_FILTERS,
      NOW,
    );
    expect(rows.map((r) => r.id)).toEqual(['header:upcoming', 'u-soon', 'u-late', 'header:past', 'p-new', 'p-old']);
  });

  it('breaks a departTo tie on the id and drops an empty section’s header', () => {
    const rows = toBoardRows([post('b'), post('a')], NO_BOARD_FILTERS, NOW);
    expect(rows.map((r) => r.id)).toEqual(['header:upcoming', 'a', 'b']);
  });

  it('shows a post once when both queries returned it', () => {
    expect(toBoardRows([post('x'), post('x')], NO_BOARD_FILTERS, NOW).filter((r) => r.kind === 'post')).toHaveLength(1);
  });

  it('files a post under past once the clock passes its end, without a refetch', () => {
    const p = post('x', { departTo: NOW + 1000 });
    expect(toBoardRows([p], NO_BOARD_FILTERS, NOW)[0]).toMatchObject({ id: 'header:upcoming' });
    expect(toBoardRows([p], NO_BOARD_FILTERS, NOW + 1001)[0]).toMatchObject({ id: 'header:past' });
  });
});

describe('toHistoryRows', () => {
  it('puts every upcoming pool first ascending, then the past descending', () => {
    const rows = toHistoryRows(
      [post('p1', { departTo: NOW - 100 }), post('u2', { departTo: NOW + 2000 }), post('p2', { departTo: NOW - 200 }), post('u1', { departTo: NOW + 1000 })],
      NOW,
    );
    expect(rows.map((r) => r.id)).toEqual(['header:upcoming', 'u1', 'u2', 'header:past', 'p1', 'p2']);
  });
});

describe('toFilterOptions', () => {
  const list = [
    post('a', { place: { id: null, label: '편의점 앞' }, departFrom: kst(12, 24, 8, 0) }),
    post('b', { departFrom: kst(12, 23, 8, 0) }),
    post('c', { departFrom: kst(12, 23, 9, 0) }),
    post('d', { route: 'nsc_to_hssc', place: { id: 'back', label: '후문' }, departFrom: kst(12, 25, 8, 0) }),
  ];

  it('lists distinct dates ascending and spots by how many posts use them', () => {
    const options = toFilterOptions(list, null);
    expect(options.dates).toEqual([
      { key: '2026-12-23', label: '12/23(수)' },
      { key: '2026-12-24', label: '12/24(목)' },
      { key: '2026-12-25', label: '12/25(금)' },
    ]);
    expect(options.places).toEqual(['정문', '편의점 앞', '후문']);
  });

  it('narrows the options to the chosen route', () => {
    expect(toFilterOptions(list, 'nsc_to_hssc').places).toEqual(['후문']);
  });
});

describe('uniqueById', () => {
  it('keeps the first of each id', () => {
    expect(uniqueById([post('a', { note: 'first' }), post('a', { note: 'second' })])[0]?.note).toBe('first');
  });
});
