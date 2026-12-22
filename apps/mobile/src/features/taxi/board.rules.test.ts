import { describe, expect, it } from 'vitest';
import {
  NO_BOARD_FILTERS,
  applyBoardFilters,
  toBoardRows,
  toDateOptions,
  toEmptyState,
  toFilterLabels,
  toFilterSheet,
  toHistoryRows,
  uniqueById,
  withFilterPick,
} from './board.rules';
import type { TaxiBoardFilters, TaxiPost } from './taxi.types';

const kst = (month: number, day: number, hour: number, minute: number) => Date.UTC(2026, month - 1, day, hour - 9, minute);
const NOW = kst(12, 22, 12, 0);
const HSSC = { group: 'hssc', label: '인사캠' };
const NSC = { group: 'nsc', label: '자과캠' };
const HYEHWA = { group: 'hyehwa-station', label: '혜화역' };
const OTHER = { group: 'other', label: null };
const CHOICES = [HSSC, NSC, HYEHWA, OTHER];

function post(id: string, overrides: Partial<TaxiPost> = {}): TaxiPost {
  return {
    id,
    authorUid: 'author',
    authorTag: 'abc#1',
    from: { group: 'hssc', label: '인사캠', detail: '정문' },
    to: { group: 'nsc', label: '자과캠', detail: '정문' },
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
  const joinable = post('up');
  const pastRecruiting = post('pastRecruiting', { departAt: NOW - 3_600_000 });
  const fullUpcoming = post('fullUpcoming', { participantUids: ['a', 'b', 'c', 'd'] });
  const closedUpcoming = post('closedUpcoming', { closedByAuthor: true });
  const departsNow = post('departsNow', { departAt: NOW });
  const all = [joinable, pastRecruiting, fullUpcoming, closedUpcoming, departsNow];

  it('keeps everything with no filter', () => {
    expect(ids(applyBoardFilters(all, NO_BOARD_FILTERS, NOW))).toEqual(ids(all));
  });

  it('shows a past recruiting post, a full upcoming post and a closed upcoming post while recruiting-only is off', () => {
    expect(ids(applyBoardFilters(all, filters({ recruitingOnly: false }), NOW))).toEqual(
      expect.arrayContaining(['pastRecruiting', 'fullUpcoming', 'closedUpcoming']),
    );
  });

  it('hides a past recruiting post, a full upcoming post and a closed upcoming post while recruiting-only is on', () => {
    const shown = ids(applyBoardFilters(all, filters({ recruitingOnly: true }), NOW));
    expect(shown).not.toContain('pastRecruiting');
    expect(shown).not.toContain('fullUpcoming');
    expect(shown).not.toContain('closedUpcoming');
  });

  it('keeps only the joinable posts while recruiting-only is on, one departing exactly now included', () => {
    expect(ids(applyBoardFilters(all, filters({ recruitingOnly: true }), NOW))).toEqual(['up', 'departsNow']);
  });

  it('filters by the departure group and by the arrival group, never by the label or detail', () => {
    const list = [
      post('a'),
      post('b', { from: { group: 'nsc', label: '자과캠', detail: '정문' }, to: { group: 'hssc', label: '인사캠', detail: '정문' } }),
      post('c', { to: { group: 'hyehwa-station', label: '혜화', detail: '4번 출구' } }),
      post('d', { from: { group: 'hssc', label: '인사캠', detail: '후문' }, to: { group: 'hyehwa-station', label: '혜화역', detail: '1번 출구' } }),
    ];
    expect(ids(applyBoardFilters(list, filters({ fromChoice: NSC }), NOW))).toEqual(['b']);
    expect(ids(applyBoardFilters(list, filters({ toChoice: HYEHWA }), NOW))).toEqual(['c', 'd']);
    expect(ids(applyBoardFilters(list, filters({ fromChoice: HSSC, toChoice: NSC }), NOW))).toEqual(['a']);
    expect(ids(applyBoardFilters(list, filters({ fromChoice: OTHER }), NOW))).toEqual([]);
  });

  it('keeps a post whose group is no longer served under no place filter', () => {
    const gone = post('gone', { from: { group: 'suwon-station', label: '수원역', detail: '1번 출구' } });
    expect(ids(applyBoardFilters([gone], NO_BOARD_FILTERS, NOW))).toEqual(['gone']);
  });

  it('matches the KST date of the departure, where UTC is still the day before', () => {
    const list = [post('night', { departAt: kst(12, 23, 23, 50) }), post('dawn', { departAt: kst(12, 24, 0, 20) })];
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-23' }), NOW))).toEqual(['night']);
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-24' }), NOW))).toEqual(['dawn']);
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-25' }), NOW))).toEqual([]);
  });

  it('combines the date with a place filter', () => {
    const list = [
      post('a', { departAt: kst(12, 23, 8, 0) }),
      post('b', { departAt: kst(12, 24, 8, 0) }),
      post('c', { departAt: kst(12, 23, 9, 0), from: { group: 'nsc', label: '자과캠', detail: '정문' } }),
    ];
    expect(ids(applyBoardFilters(list, filters({ dateKey: '2026-12-23', fromChoice: HSSC }), NOW))).toEqual(['a']);
  });
});

describe('toBoardRows', () => {
  it('lists upcoming ascending with no header, then past descending under a divider and its header', () => {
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
    expect(rows.map((r) => r.id)).toEqual(['u-soon', 'u-late', 'divider:past', 'header:past', 'p-new', 'p-old']);
    expect(rows.map((r) => r.kind)).toEqual(['post', 'post', 'divider', 'header', 'post', 'post']);
  });

  it('breaks a departAt tie on the id, and a list of upcoming posts alone has no header or divider', () => {
    const rows = toBoardRows([post('b'), post('a')], NO_BOARD_FILTERS, NOW);
    expect(rows.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('shows the past group alone under its header, with no divider above it, when nothing is upcoming', () => {
    const rows = toBoardRows([post('p-old', { departAt: NOW - 7_200_000 }), post('p-new', { departAt: NOW - 3_600_000 })], NO_BOARD_FILTERS, NOW);
    expect(rows.map((r) => r.id)).toEqual(['header:past', 'p-new', 'p-old']);
    expect(rows[0]).toMatchObject({ kind: 'header', title: '지난 모집' });
  });

  it('drops the past section along with the non-joinable posts while recruiting-only is on', () => {
    const list = [post('soon'), post('gone', { departAt: NOW - 3_600_000 }), post('full', { participantUids: ['a', 'b', 'c', 'd'] })];
    expect(toBoardRows(list, filters({ recruitingOnly: true }), NOW).map((r) => r.id)).toEqual(['soon']);
    expect(toBoardRows(list, NO_BOARD_FILTERS, NOW).map((r) => r.id)).toEqual(['full', 'soon', 'divider:past', 'header:past', 'gone']);
  });

  it('shows a post once when both queries returned it', () => {
    expect(toBoardRows([post('x'), post('x')], NO_BOARD_FILTERS, NOW).filter((r) => r.kind === 'post')).toHaveLength(1);
  });

  it('files a post under past once the clock passes its departure, without a refetch', () => {
    const p = post('x', { departAt: NOW + 1000 });
    expect(toBoardRows([p], NO_BOARD_FILTERS, NOW)[0]).toMatchObject({ kind: 'post', id: 'x' });
    expect(toBoardRows([p], NO_BOARD_FILTERS, NOW + 1001)[0]).toMatchObject({ kind: 'header', id: 'header:past' });
  });
});

describe('toHistoryRows', () => {
  it('puts every upcoming pool first ascending, then the past descending behind a divider', () => {
    const rows = toHistoryRows(
      [post('p1', { departAt: NOW - 100 }), post('u2', { departAt: NOW + 2000 }), post('p2', { departAt: NOW - 200 }), post('u1', { departAt: NOW + 1000 })],
      NOW,
    );
    expect(rows.map((r) => r.id)).toEqual(['u1', 'u2', 'divider:past', 'header:past', 'p1', 'p2']);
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

  it('lists the given choices for either side and the posts’ dates for the date', () => {
    expect(toFilterSheet('to', filters({ toChoice: NSC }), CHOICES, dates)).toEqual({
      key: 'to',
      title: '도착지',
      selected: 'nsc',
      options: [
        { value: 'hssc', label: '인사캠' },
        { value: 'nsc', label: '자과캠' },
        { value: 'hyehwa-station', label: '혜화역' },
        { value: 'other', label: '기타' },
      ],
    });
    expect(toFilterSheet('date', NO_BOARD_FILTERS, CHOICES, dates)).toEqual({ key: 'date', title: '날짜', selected: null, options: dates });
  });

  it('sets one filter per pick and clears it on 전체', () => {
    const picked = withFilterPick(NO_BOARD_FILTERS, 'from', 'hyehwa-station', CHOICES);
    expect(picked).toEqual(filters({ fromChoice: HYEHWA }));
    expect(withFilterPick(picked, 'to', 'other', CHOICES)).toEqual(filters({ fromChoice: HYEHWA, toChoice: OTHER }));
    expect(withFilterPick(picked, 'from', null, CHOICES)).toEqual(NO_BOARD_FILTERS);
    expect(withFilterPick(picked, 'date', '2026-12-24', CHOICES)).toEqual(filters({ fromChoice: HYEHWA, dateKey: '2026-12-24' }));
  });
});

describe('toFilterLabels', () => {
  it('names each dropdown while it is unset', () => {
    expect(toFilterLabels(NO_BOARD_FILTERS)).toEqual({
      from: { text: '출발지', isSet: false },
      to: { text: '도착지', isSet: false },
      date: { text: '날짜', isSet: false },
    });
  });

  it('shows the picked value once set', () => {
    expect(toFilterLabels(filters({ fromChoice: HSSC, toChoice: HYEHWA, dateKey: '2026-12-24' }))).toEqual({
      from: { text: '인사캠 출발', isSet: true },
      to: { text: '혜화역 도착', isSet: true },
      date: { text: '12/24(목)', isSet: true },
    });
    expect(toFilterLabels(filters({ toChoice: OTHER })).to).toEqual({ text: '기타 도착', isSet: true });
  });
});

describe('uniqueById', () => {
  it('keeps the first of each id', () => {
    expect(uniqueById([post('a', { note: 'first' }), post('a', { note: 'second' })])[0]?.note).toBe('first');
  });
});

describe('toEmptyState', () => {
  it('invites the first recruitment when no filter is set and the board has no posts', () => {
    expect(toEmptyState('find', NO_BOARD_FILTERS)).toEqual({
      title: '아직 같이 탈 택시가 없어요',
      description: '먼저 모집하고 택시비를 나눠 보세요',
      resetsFilters: false,
    });
  });

  it.each([
    ['출발지', filters({ fromChoice: HSSC })],
    ['도착지', filters({ toChoice: NSC })],
    ['날짜', filters({ dateKey: '2026-12-24' })],
    ['모집중만', filters({ recruitingOnly: true })],
  ])('offers to clear the filters when only the %s filter is set and nothing matches', (_name, set) => {
    expect(toEmptyState('find', set)).toEqual({
      title: '조건에 맞는 택시가 없어요',
      description: '원하는 택시가 없으면 직접 모집해 보세요',
      resetsFilters: true,
    });
  });

  it('ignores the filters on the history tab, which has none', () => {
    const history = {
      title: '아직 내 택시가 없어요',
      description: '모집하거나 참여한 택시를 여기서 볼 수 있어요',
      resetsFilters: false,
    };
    expect(toEmptyState('history', NO_BOARD_FILTERS)).toEqual(history);
    expect(toEmptyState('history', filters({ fromChoice: HSSC, recruitingOnly: true }))).toEqual(history);
  });
});
