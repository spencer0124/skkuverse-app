import { describe, expect, it } from 'vitest';
import { noticeDetailSchema } from './notices.schema';
import scheduleDetail from './__fixtures__/notice-detail.schedule.json';
import dummyBriefs from './__fixtures__/notice-briefs.json';

const base = {
  sourceId: 'skku-main',
  articleNo: 1,
  title: 't',
  department: null,
  date: '2026-11-26',
  views: 0,
  sourceUrl: 'https://example.edu/1',
  isEdited: false,
  contentMarkdown: null,
  attachments: [],
};

const goodItem = {
  id: 'a1',
  title: '설명회',
  status: 'scheduled',
  start: { date: '2026-12-02', time: '15:00' },
  end: { date: '2026-12-02', time: '17:00' },
  place: { text: '국제관 9B217', name: '국제관', mapTarget: { skkuId: 9, spaceCd: '9B217' } },
  occurrences: [{ start: { date: '2026-12-02', time: '15:00' }, end: { date: '2026-12-02', time: '17:00' } }],
  omittedCount: 0,
};

const v1Item = {
  id: 'a1',
  title: '설명회',
  start: { date: '2026-12-02', time: '15:00' },
  end: { date: '2026-12-02', time: '17:00' },
  precision: 'week',
  repeat: { freq: 'weekly', byDay: ['WE'] },
  except: ['2026-12-09'],
  slots: [{ start: { date: '2026-12-02', time: '15:00' }, text: '개회' }],
  status: 'scheduled',
  quote: '일정은 변동될 수 있음',
  place: { text: '국제관 9B217', name: '국제관', mapTarget: { skkuId: 9, spaceCd: '9B217' } },
};

const UNREAD_KEYS = ['rdate', 'gaps', 'places'];

function withoutUnread(entry: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(entry)
      .filter(([key]) => !UNREAD_KEYS.includes(key))
      .map(([key, value]) => [key, key === 'parts' && Array.isArray(value) ? value.map(withoutUnread) : value]),
  );
}

describe('noticeDetailSchema schedule', () => {
  it('keeps what it draws of the schedule the server serves: a series, a deadline, a gap, parts and a latest day', () => {
    const detail = noticeDetailSchema.parse(scheduleDetail.data);

    expect(detail.schedule).toEqual(scheduleDetail.data.schedule.map(withoutUnread));
  });

  it('keeps a plain item as the server sent it', () => {
    const detail = noticeDetailSchema.parse({ ...base, schedule: [goodItem] });

    expect(detail.schedule).toEqual([goodItem]);
  });

  it('keeps an omitted count of null for a series with no end', () => {
    const endless = { ...goodItem, rrule: { freq: 'daily' }, omittedCount: null };

    const detail = noticeDetailSchema.parse({ ...base, schedule: [endless] });

    expect(detail.schedule).toEqual([endless]);
  });

  it.each<[string, unknown]>([
    ['null', null],
    ['an empty list', []],
    ['absent, from an older server', undefined],
    ['not a list', { id: 'a1' }],
  ])('reads %s as no schedule and never fails the screen', (_name, schedule) => {
    const detail = noticeDetailSchema.parse({ ...base, schedule });

    expect(detail.schedule).toBeNull();
    expect(detail.title).toBe('t');
  });

  it('reads a v1 schedule as no schedule without failing the screen', () => {
    const detail = noticeDetailSchema.parse({ ...base, schedule: [v1Item, { ...v1Item, id: 'a2' }] });

    expect(detail.schedule).toBeNull();
    expect(detail.title).toBe('t');
  });

  it('keeps a v2 item beside a v1 one in the same list', () => {
    const detail = noticeDetailSchema.parse({ ...base, schedule: [v1Item, goodItem] });

    expect(detail.schedule).toEqual([goodItem]);
  });

  it('keeps an item and a part whose status this build lacks, with no status', () => {
    const raw = { ...goodItem, status: 'postponed', parts: [{ ...goodItem, id: 'p1', status: 'closed' }] };

    const detail = noticeDetailSchema.parse({ ...base, schedule: [raw] });

    expect(detail.schedule).toEqual([{ ...goodItem, status: null, parts: [{ ...goodItem, id: 'p1', status: null }] }]);
  });

  it('keeps an item whose frequency this build lacks, drawn from its dates without the series', () => {
    const detail = noticeDetailSchema.parse({ ...base, schedule: [{ ...goodItem, rrule: { freq: 'monthly', byDay: ['MO'] } }] });

    expect(detail.schedule).toEqual([goodItem]);
  });

  it.each<[string, unknown]>([
    ['neither a start nor an end', { ...goodItem, start: undefined, end: undefined }],
    ['a series with no start', { ...goodItem, start: undefined, rrule: { freq: 'weekly' } }],
    ['a series with no start and a frequency this build lacks', { ...goodItem, start: undefined, rrule: { freq: 'monthly' } }],
    ['a malformed date', { ...goodItem, start: { date: 'tomorrow' } }],
    ['no occurrences list', { ...goodItem, occurrences: undefined }],
    ['no omitted count', { ...goodItem, omittedCount: undefined }],
    ['a negative omitted count', { ...goodItem, omittedCount: -1 }],
  ])('drops an item with %s and keeps the rest', (_name, bad) => {
    const detail = noticeDetailSchema.parse({ ...base, schedule: [bad, goodItem] });

    expect(detail.schedule).toEqual([goodItem]);
  });

  it('reads a point with a latest day as a period, dropping the time beside it', () => {
    const period = { date: '2026-12-01', latest: '2026-12-10' };
    const raw = { ...goodItem, start: { ...period, time: '09:00' }, end: undefined, occurrences: [{ start: { ...period, time: '09:00' } }] };

    const detail = noticeDetailSchema.parse({ ...base, schedule: [raw] });

    expect(detail.schedule).toEqual([{ ...goodItem, start: period, end: undefined, occurrences: [{ start: period }] }]);
  });

  it('drops an occurrence with neither a start nor an end and keeps its item', () => {
    const raw = { ...goodItem, occurrences: [{}, goodItem.occurrences[0]] };

    const detail = noticeDetailSchema.parse({ ...base, schedule: [raw] });

    expect(detail.schedule).toEqual([goodItem]);
  });

  it('drops a malformed occurrence, a part and a skipped day and keeps their item', () => {
    const raw = {
      ...goodItem,
      exdate: ['2026-12-09', 'not a day'],
      occurrences: [{ start: { date: 'x' } }, goodItem.occurrences[0]],
      parts: [{ ...goodItem, id: 'p1', omittedCount: -1 }, { ...goodItem, id: 'p2', occurrences: goodItem.occurrences }],
    };

    const detail = noticeDetailSchema.parse({ ...base, schedule: [raw] });

    expect(detail.schedule).toEqual([
      {
        ...goodItem,
        exdate: ['2026-12-09'],
        parts: [{ ...goodItem, id: 'p2' }],
      },
    ]);
  });
});

describe('the dummy briefs', () => {
  it.each(dummyBriefs.filter((brief) => brief.schedule !== null).map((brief) => [`${brief.sourceId}/${brief.articleNo}`, brief.schedule] as const))(
    'carry a schedule the parser reads whole, in %s',
    (_id, schedule) => {
      const detail = noticeDetailSchema.parse({ ...base, schedule });

      expect(detail.schedule).toEqual(schedule);
    },
  );
});
