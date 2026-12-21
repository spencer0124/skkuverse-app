import { describe, expect, it } from 'vitest';
import { parseOrThrow } from '@skkuverse/shared';
import { smartScheduleSchema } from './smart-schedule.schema';
import dayStates from './__fixtures__/smart-day-states-ko.json';

type Raw = Record<string, unknown>;

const SCHOOL_PAGE = { actionType: 'external', actionValue: 'https://www.skku.edu/skku/campus/support/welfare_12.do' };

function parseDays(edit: (days: Raw[]) => void = () => {}) {
  const data = structuredClone(dayStates.data) as unknown as Raw & { days: Raw[] };
  edit(data.days);
  return parseOrThrow(smartScheduleSchema, data, 'smart schedule').days;
}

const dayOn = (days: ReturnType<typeof parseDays>, date: string) => days.find((day) => day.date === date);

describe('the link of a schedule notice', () => {
  it('is read as the server sent it, on the notice of a day the school has not posted', () => {
    const notPosted = dayOn(parseDays(), '2027-03-08');

    expect(notPosted?.notices).toEqual([
      { style: 'info', text: '학교에서 아직 2027년 1학기 시간표를 공지하지 않았어요', source: 'service', link: SCHOOL_PAGE },
    ]);
  });

  it('is absent from a notice that has none', () => {
    const [notice] = dayOn(parseDays(), '2026-12-21')?.notices ?? [];

    expect(notice).toStrictEqual({ style: 'ai', text: '도착 시간은 실시간 교통 상황을 반영해요', source: 'service' });
  });

  it.each<[string, unknown]>([
    ['an action type this build cannot open', { actionType: 'teleport', actionValue: 'https://www.skku.edu/' }],
    ['no action type', { actionValue: 'https://www.skku.edu/' }],
    ['an empty value', { actionType: 'external', actionValue: '' }],
    ['no value', { actionType: 'external' }],
    ['a null link', null],
    ['a link that is not an object', 'https://www.skku.edu/'],
  ])('is dropped alone, the notice keeping its text, for %s', (_name, link) => {
    const days = parseDays((raw) => {
      const notice = (raw.find((day) => day.date === '2027-03-08')?.notices as Raw[])[0];
      notice.link = link;
    });

    expect(dayOn(days, '2027-03-08')?.notices).toStrictEqual([
      { style: 'info', text: '학교에서 아직 2027년 1학기 시간표를 공지하지 않았어요', source: 'service' },
    ]);
  });
});

describe('the weekday of a day', () => {
  it('is read as 1 for Monday through 7 for Sunday', () => {
    const days = parseDays();

    expect(dayOn(days, '2026-12-21')?.dayOfWeek).toBe(1);
    expect(dayOn(days, '2027-03-13')?.dayOfWeek).toBe(6);
  });

  it.each([0, 8, -1, 1.5])('drops the day alone when it is %s', (weekday) => {
    const days = parseDays((raw) => {
      raw.find((day) => day.date === '2026-12-25')!.dayOfWeek = weekday;
    });

    expect(dayOn(days, '2026-12-25')).toBeUndefined();
    expect(days.map((day) => day.date)).toHaveLength(5);
  });
});
