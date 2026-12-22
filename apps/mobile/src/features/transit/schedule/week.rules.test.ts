import { describe, expect, it } from 'vitest';
import type { DaySchedule, IsoWeekday } from '../transit.types';
import { toInitialDayIndex } from './week.rules';

const day = (date: string, dayOfWeek: IsoWeekday): DaySchedule => ({
  date,
  dayOfWeek,
  display: 'schedule',
  notices: [],
  schedule: [],
});

const WEEK_OF_DEC_21: DaySchedule[] = [
  day('2026-12-21', 1),
  day('2026-12-22', 2),
  day('2026-12-23', 3),
  day('2026-12-24', 4),
  day('2026-12-25', 5),
  day('2026-12-26', 6),
  day('2026-12-27', 7),
];

const WEEK_OF_DEC_28: DaySchedule[] = [day('2026-12-28', 1), day('2026-12-29', 2), day('2026-12-30', 3)];

describe('toInitialDayIndex: the day the schedule opens on', () => {
  it("opens on the server's day when nothing is requested", () => {
    expect(toInitialDayIndex(WEEK_OF_DEC_21, '2026-12-22', undefined)).toBe(1);
  });

  it('opens on the requested day when the schedule carries it', () => {
    expect(toInitialDayIndex(WEEK_OF_DEC_21, '2026-12-21', '2026-12-23')).toBe(2);
  });

  it('opens on the requested day when the server named no day', () => {
    expect(toInitialDayIndex(WEEK_OF_DEC_21, undefined, '2026-12-23')).toBe(2);
  });

  it('counts the requested day across weeks, as a position in the whole list', () => {
    const days = [...WEEK_OF_DEC_21, ...WEEK_OF_DEC_28];
    expect(toInitialDayIndex(days, '2026-12-21', '2026-12-29')).toBe(8);
  });

  it.each([
    ['a day before the schedule', '2026-12-20'],
    ['a day after the schedule', '2027-01-05'],
    ['text that is not a date', 'tomorrow'],
    ['an empty string', ''],
  ])("keeps the server's day when the request is %s", (_label, requested) => {
    expect(toInitialDayIndex(WEEK_OF_DEC_21, '2026-12-22', requested)).toBe(1);
  });

  it.each([
    ['names none', undefined],
    ['names a day the schedule lacks', '2030-01-01'],
  ])('opens on the first day when the server %s and nothing is requested', (_label, serverDay) => {
    expect(toInitialDayIndex(WEEK_OF_DEC_21, serverDay, undefined)).toBe(0);
  });

  it('opens on the first day when neither day is in the schedule', () => {
    expect(toInitialDayIndex(WEEK_OF_DEC_21, '2030-01-01', '2030-01-02')).toBe(0);
  });

  it('opens on the first day of an empty schedule', () => {
    expect(toInitialDayIndex([], '2026-12-22', '2026-12-23')).toBe(0);
  });

  it('opens on the first of two days that carry the same date, as the server day does', () => {
    const days = [day('2026-12-21', 1), day('2026-12-22', 2), day('2026-12-22', 2)];
    expect(toInitialDayIndex(days, '2026-12-21', '2026-12-22')).toBe(1);
  });
});
