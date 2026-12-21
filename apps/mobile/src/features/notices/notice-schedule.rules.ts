import { KST_OFFSET_MS, kstDate } from '@skkuverse/shared';
import {
  MIN_SCHEDULE_FOLDED_ROWS,
  SCHEDULE_KEPT_AHEAD_ROWS,
  SCHEDULE_KEPT_PAST_ROWS,
  SCHEDULE_WEEKDAYS,
  SUNDAY_ZERO_WEEKDAYS,
} from './notice-schedule.constants';
import type {
  NoticeScheduleDateLabel,
  NoticeScheduleDay,
  NoticeScheduleEntry,
  NoticeScheduleFold,
  NoticeScheduleItem,
  NoticeSchedulePhase,
  NoticeSchedulePlace,
  NoticeSchedulePoint,
  NoticeSchedulePointLabel,
  NoticeScheduleRrule,
  NoticeScheduleSpan,
  NoticeScheduleWeekday,
  NoticeScheduleWhen,
  NoticeScreenScheduleRow,
  SundayZeroWeekday,
} from './notice-schedule.types';

const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;
const DAYS_PER_WEEK = 7;
const MINUTES_PER_HOUR = 60;
const TIME_RE = /^(\d{1,2}):(\d{2})$/;
const META_SEPARATOR = ' · ';

function dayMs(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function weekdayOf(date: string): SundayZeroWeekday {
  return SUNDAY_ZERO_WEEKDAYS[new Date(dayMs(date)).getUTCDay()];
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function minutesOf(time: string | undefined): number | null {
  if (time === undefined) return null;
  const match = TIME_RE.exec(time);
  return match === null ? null : Number(match[1]) * MINUTES_PER_HOUR + Number(match[2]);
}

function lastDayOf(point: NoticeSchedulePoint): string {
  return point.latest !== undefined && point.latest > point.date ? point.latest : point.date;
}

function validEnd({ start, end }: NoticeScheduleSpan): NoticeSchedulePoint | null {
  if (end === undefined) return null;
  if (start === undefined) return end;
  const endDay = lastDayOf(end);
  if (endDay !== start.date) return endDay < start.date ? null : end;
  const startMinutes = minutesOf(start.time);
  const endMinutes = minutesOf(end.time);
  return startMinutes !== null && endMinutes !== null && endMinutes < startMinutes ? null : end;
}

type Occurrence = NoticeScheduleSpan & { first: NoticeSchedulePoint; last: NoticeSchedulePoint };

function toOccurrence(span: NoticeScheduleSpan): Occurrence | null {
  const first = span.start ?? span.end;
  const last = span.end ?? span.start;
  return first === undefined || last === undefined ? null : { ...span, first, last };
}

function decideOccurrencePhase(occurrence: Occurrence, today: string, nowMinutes: number): NoticeSchedulePhase {
  const { first, last } = occurrence;
  const lastDay = lastDayOf(last);
  const lastMinutes = last.latest === undefined ? minutesOf(last.time) : null;
  if (today > lastDay || (today === lastDay && lastMinutes !== null && nowMinutes >= lastMinutes)) return 'past';
  return today < first.date ? 'upcoming' : 'ongoing';
}

export function decideSchedulePhase(entry: NoticeScheduleEntry, now: Date): NoticeSchedulePhase {
  const today = kstDate(now.getTime());
  const nowMinutes = Math.floor(((now.getTime() + KST_OFFSET_MS) % MS_PER_DAY) / MS_PER_MINUTE);
  const listed = entry.occurrences.map(toOccurrence).filter((occurrence) => occurrence !== null);
  const own = toOccurrence(entry);
  const occurrences = listed.length > 0 ? listed : own === null ? [] : [own];
  const phases = occurrences.map((occurrence) => decideOccurrencePhase(occurrence, today, nowMinutes));
  if (phases.includes('ongoing')) return 'ongoing';
  if (phases.length > 0 && phases.every((phase) => phase === 'past') && entry.omittedCount === 0) return 'past';
  return 'upcoming';
}

function toDay(date: string, todayYear: number): NoticeScheduleDay {
  const [year, month, day] = date.split('-').map(Number);
  return { otherYear: year === todayYear ? null : year, month, day, weekday: weekdayOf(date) };
}

export function toScheduleDay(date: string, now: Date): NoticeScheduleDay {
  return toDay(date, Number(kstDate(now.getTime()).slice(0, 4)));
}

function toPeriodLabel(point: NoticeSchedulePoint, todayYear: number): NoticeSchedulePointLabel {
  const first = toDay(point.date, todayYear);
  const last = toDay(lastDayOf(point), todayYear);
  const [year, month] = point.date.split('-').map(Number);
  const lastOfMonth = lastDayOfMonth(year, month);
  const sameMonth = point.date.slice(0, 7) === lastDayOf(point).slice(0, 7);
  if (sameMonth) {
    const from = first.day;
    const to = last.day;
    if (from === 1 && to === lastOfMonth) return { kind: 'month', otherYear: first.otherYear, month };
    if (to - from === DAYS_PER_WEEK - 1 && to === lastOfMonth) {
      return { kind: 'lastWeek', otherYear: first.otherYear, month };
    }
    if (from === 1 && to === 10) return { kind: 'tenDays', otherYear: first.otherYear, month, tenDays: 'early' };
    if (from === 11 && to === 20) return { kind: 'tenDays', otherYear: first.otherYear, month, tenDays: 'mid' };
    if (from === 21 && to === lastOfMonth) return { kind: 'tenDays', otherYear: first.otherYear, month, tenDays: 'late' };
    if (to - from === DAYS_PER_WEEK - 1 && (from - 1) % DAYS_PER_WEEK === 0) {
      return { kind: 'week', otherYear: first.otherYear, month, week: (from - 1) / DAYS_PER_WEEK + 1 };
    }
  }
  return { kind: 'dayRange', from: first, to: last };
}

function toPointLabel(point: NoticeSchedulePoint, now: Date, isRelativeAllowed: boolean): NoticeSchedulePointLabel {
  const today = kstDate(now.getTime());
  const todayYear = Number(today.slice(0, 4));
  if (point.latest !== undefined && point.latest > point.date) return toPeriodLabel(point, todayYear);
  if (isRelativeAllowed) {
    const daysAway = Math.round((dayMs(point.date) - dayMs(today)) / MS_PER_DAY);
    if (daysAway === 0) return { kind: 'relative', day: 'today' };
    if (daysAway === 1) return { kind: 'relative', day: 'tomorrow' };
    if (daysAway === -1) return { kind: 'relative', day: 'yesterday' };
  }
  return { kind: 'day', date: toDay(point.date, todayYear) };
}

function byMondayFirst(a: NoticeScheduleWeekday, b: NoticeScheduleWeekday): number {
  return SCHEDULE_WEEKDAYS.indexOf(a) - SCHEDULE_WEEKDAYS.indexOf(b);
}

function toSundayZeroWeekday(code: NoticeScheduleWeekday): SundayZeroWeekday {
  return SUNDAY_ZERO_WEEKDAYS[(SCHEDULE_WEEKDAYS.indexOf(code) + 1) % DAYS_PER_WEEK];
}

function weekdaysOf(rrule: NoticeScheduleRrule, start: NoticeSchedulePoint | undefined): SundayZeroWeekday[] {
  if (rrule.freq === 'daily') return [];
  const byDay = rrule.byDay ?? [];
  if (byDay.length === 0) return start === undefined ? [] : [weekdayOf(start.date)];
  return [...new Set(byDay)].sort(byMondayFirst).map(toSundayZeroWeekday);
}

function isSamePoint(a: NoticeSchedulePoint, b: NoticeSchedulePoint): boolean {
  return a.date === b.date && lastDayOf(a) === lastDayOf(b);
}

export function toScheduleDateLabel(
  span: NoticeScheduleSpan & { rrule?: NoticeScheduleRrule },
  now: Date,
): NoticeScheduleDateLabel {
  const { start, rrule } = span;
  const end = validEnd(span);
  if (rrule !== undefined) {
    const todayYear = Number(kstDate(now.getTime()).slice(0, 4));
    return {
      kind: 'repeat',
      freq: rrule.freq,
      weekdays: weekdaysOf(rrule, start),
      until: rrule.until === undefined ? null : toDay(rrule.until, todayYear),
    };
  }
  if (start === undefined) {
    return { kind: 'deadline', to: toPointLabel(end ?? { date: kstDate(now.getTime()) }, now, true) };
  }
  if (end === null || isSamePoint(start, end) || (end.latest === undefined && end.date === start.date)) {
    return toPointLabel(start, now, true);
  }
  return { kind: 'range', from: toPointLabel(start, now, false), to: toPointLabel(end, now, false) };
}

export function toScheduleTimeText(span: NoticeScheduleSpan): string | null {
  const startTime = span.start?.time;
  const endTime = validEnd(span)?.time;
  if (startTime === undefined) return endTime ?? null;
  return endTime === undefined ? startTime : `${startTime}–${endTime}`;
}

export function toScheduleWhen(
  span: NoticeScheduleSpan & { rrule?: NoticeScheduleRrule },
  now: Date,
): NoticeScheduleWhen {
  const date = toScheduleDateLabel(span, now);
  const endTime = validEnd(span)?.time ?? null;
  if (date.kind === 'range') {
    return { kind: 'range', from: date.from, fromTime: span.start?.time ?? null, to: date.to, toTime: endTime };
  }
  if (date.kind === 'deadline') return { kind: 'deadline', to: date.to, time: endTime };
  return { kind: 'at', date, time: toScheduleTimeText(span) };
}

export function hasScheduleDetail(entry: NoticeScheduleItem): boolean {
  return (
    (entry.parts?.length ?? 0) > 0 ||
    entry.occurrences.length > 1 ||
    (entry.omittedCount ?? 0) > 0 ||
    (entry.exdate?.length ?? 0) > 0
  );
}

export interface NoticeScheduleMetaLine {
  textBeforePlace: string | null;
  place: NoticeSchedulePlace | null;
  text: string;
}

export function toScheduleMetaLine(
  when: string | null,
  place: NoticeSchedulePlace | undefined,
): NoticeScheduleMetaLine | null {
  const whenText = when === '' ? null : when;
  const shownPlace = place !== undefined && place.text !== '' ? place : null;
  if (shownPlace === null) return whenText === null ? null : { textBeforePlace: whenText, place: null, text: whenText };
  if (whenText === null) return { textBeforePlace: null, place: shownPlace, text: shownPlace.text };
  const textBeforePlace = `${whenText}${META_SEPARATOR}`;
  return { textBeforePlace, place: shownPlace, text: `${textBeforePlace}${shownPlace.text}` };
}

export interface ToScheduleWindowInputs {
  schedule: readonly NoticeScheduleItem[];
  now: Date;
  expandedFolds: ReadonlySet<NoticeScheduleFold>;
}

type ScheduleItemRow = Extract<NoticeScreenScheduleRow, { kind: 'item' }>;

function toFolded(
  fold: NoticeScheduleFold,
  hidden: readonly ScheduleItemRow[],
  expandedFolds: ReadonlySet<NoticeScheduleFold>,
): NoticeScreenScheduleRow[] {
  if (hidden.length < MIN_SCHEDULE_FOLDED_ROWS) return [...hidden];
  const isExpanded = expandedFolds.has(fold);
  const expander: NoticeScreenScheduleRow = { kind: 'expander', fold, hiddenCount: hidden.length, isExpanded };
  if (!isExpanded) return [expander];
  return fold === 'past' ? [expander, ...hidden] : [...hidden, expander];
}

function splitAtFirstLive(rows: readonly ScheduleItemRow[]): {
  leadingPast: readonly ScheduleItemRow[];
  fromFirstLive: readonly ScheduleItemRow[];
} {
  const firstLiveIndex = rows.findIndex((row) => row.phase !== 'past');
  const splitIndex = firstLiveIndex === -1 ? rows.length : firstLiveIndex;
  return { leadingPast: rows.slice(0, splitIndex), fromFirstLive: rows.slice(splitIndex) };
}

export function toScheduleWindow({ schedule, now, expandedFolds }: ToScheduleWindowInputs): NoticeScreenScheduleRow[] {
  const rows = schedule.map((item): ScheduleItemRow => ({ kind: 'item', item, phase: decideSchedulePhase(item, now) }));
  const { leadingPast, fromFirstLive } = splitAtFirstLive(rows);
  const foldedPastCount = Math.max(0, leadingPast.length - SCHEDULE_KEPT_PAST_ROWS);
  return [
    ...toFolded('past', leadingPast.slice(0, foldedPastCount), expandedFolds),
    ...leadingPast.slice(foldedPastCount),
    ...fromFirstLive.slice(0, SCHEDULE_KEPT_AHEAD_ROWS),
    ...toFolded('more', fromFirstLive.slice(SCHEDULE_KEPT_AHEAD_ROWS), expandedFolds),
  ];
}
