import { describe, expect, it } from 'vitest';
import { parseOrThrow } from '@skkuverse/shared';
import { smartScheduleSchema } from '../smart-schedule.schema';
import type { DaySchedule } from '../transit.types';
import { entriesOf, toDayView } from './day-view.rules';
import dayStates from '../__fixtures__/smart-day-states-ko.json';

type Raw = Record<string, unknown>;

const SCHOOL_PAGE = { actionType: 'external', actionValue: 'https://www.skku.edu/skku/campus/support/welfare_12.do' };

function parseWith(edit: (days: Raw[]) => void = () => {}) {
  const data = structuredClone(dayStates.data) as unknown as Raw & { days: Raw[] };
  edit(data.days);
  return parseOrThrow(smartScheduleSchema, data, 'smart schedule');
}

const dayShowing = (display: string): DaySchedule => {
  const day = parseWith().days.find((each) => each.display === display);
  if (!day) throw new Error(`the fixture has no ${display} day`);
  return day;
};

describe('toDayView: each state shows the text the server sent', () => {
  it('lists the runs of a schedule day under the notice the server wrote', () => {
    const view = toDayView(dayShowing('schedule'));

    expect(view.body).toMatchObject({ kind: 'runs' });
    expect(view.body.kind === 'runs' && view.body.entries.map((entry) => entry.time)).toEqual(['10:00']);
    expect(view.notices.map((notice) => notice.text)).toEqual(['도착 시간은 실시간 교통 상황을 반영해요']);
  });

  it('gives a day off its label and no notice', () => {
    const view = toDayView(dayShowing('noService'));

    expect(view).toEqual({ body: { kind: 'noService', label: '기독탄신일' }, notices: [] });
  });

  it('gives a day the school has not posted its notice and the link of the school page, and no runs', () => {
    const view = toDayView(dayShowing('notPosted'));

    expect(view.body).toEqual({ kind: 'empty' });
    expect(view.notices).toEqual([
      { style: 'info', text: '학교에서 아직 2027년 1학기 시간표를 공지하지 않았어요', source: 'service', link: SCHOOL_PAGE },
    ]);
  });

  it('lists the runs of an upcoming day under every notice the server wrote, the start last, none of them running', () => {
    const view = toDayView(dayShowing('upcoming'));

    expect(view.body).toMatchObject({ kind: 'timetable' });
    expect(view.body.kind === 'timetable' && view.body.entries.map((entry) => entry.time)).toEqual(['07:40']);
    expect(view.notices.map((notice) => notice.text)).toEqual(['시범 운행 · 무료 · 킹고M QR 탑승', '3/2(화)부터 운행']);
  });

  it('gives an ended day its text and no runs', () => {
    const view = toDayView(dayShowing('ended'));

    expect(view).toEqual({
      body: { kind: 'empty' },
      notices: [{ style: 'info', text: '운행이 종료되었습니다', source: 'service' }],
    });
  });

  it('gives a hidden day nothing', () => {
    expect(toDayView(dayShowing('hidden'))).toEqual({ body: { kind: 'empty' }, notices: [] });
  });
});

describe('entriesOf', () => {
  it('hands over the entries of a running day and of a day listed as a timetable, and nothing for the rest', () => {
    expect(entriesOf(toDayView(dayShowing('schedule')).body)?.map((entry) => entry.time)).toEqual(['10:00']);
    expect(entriesOf(toDayView(dayShowing('upcoming')).body)?.map((entry) => entry.time)).toEqual(['07:40']);
    expect(entriesOf(toDayView(dayShowing('noService')).body)).toBeUndefined();
    expect(entriesOf(toDayView(dayShowing('ended')).body)).toBeUndefined();
  });
});

describe('toDayView: a display this build does not know', () => {
  const unknownDay = (edit: (day: Raw) => void) => {
    const parsed = parseWith((days) => {
      const day = days.find((each) => each.date === '2027-03-01') as Raw;
      day.display = 'paused';
      edit(day);
    });
    return parsed.days.find((each) => each.date === '2027-03-01') as DaySchedule;
  };

  it('keeps its runs and its notices, and counts none of the runs as running', () => {
    const view = toDayView(unknownDay(() => {}));

    expect(view.body).toMatchObject({ kind: 'timetable' });
    expect(view.notices.map((notice) => notice.text)).toEqual(['시범 운행 · 무료 · 킹고M QR 탑승', '3/2(화)부터 운행']);
  });

  it('keeps its notices when it has no runs', () => {
    const view = toDayView(unknownDay((day) => (day.schedule = [])));

    expect(view.body).toEqual({ kind: 'empty' });
    expect(view.notices).toHaveLength(2);
  });
});

describe('a week the school has not posted', () => {
  it('reads as an active schedule whose days each carry the notice, so no day leaves the screen an error to show', () => {
    const week = parseWith((days) => {
      const notPosted = days.find((each) => each.date === '2027-03-08') as Raw;
      days.splice(0, days.length, ...[8, 9, 10, 11, 12].map((date) => ({ ...notPosted, date: `2027-03-${String(date).padStart(2, '0')}`, dayOfWeek: date - 7 })));
    });

    expect(week.status).toBe('active');
    expect(week.days.map((day) => toDayView(day).body.kind)).toEqual(Array(5).fill('empty'));
    expect(week.days.every((day) => toDayView(day).notices[0]?.link?.actionType === 'external')).toBe(true);
  });
});
