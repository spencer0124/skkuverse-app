import type {
  SCHEDULE_FOLDS,
  SCHEDULE_FREQUENCIES,
  SCHEDULE_STATUSES,
  SCHEDULE_WEEKDAYS,
  SUNDAY_ZERO_WEEKDAYS,
} from './notice-schedule.constants';

export type NoticeScheduleStatus = (typeof SCHEDULE_STATUSES)[number];
export type NoticeScheduleFrequency = (typeof SCHEDULE_FREQUENCIES)[number];
export type NoticeScheduleWeekday = (typeof SCHEDULE_WEEKDAYS)[number];
export type SundayZeroWeekday = (typeof SUNDAY_ZERO_WEEKDAYS)[number];

export type SeoulClockTime = string;

export interface NoticeScheduleExactPoint {
  date: string;
  time?: SeoulClockTime;
  latest?: undefined;
}

export interface NoticeSchedulePeriodPoint {
  date: string;
  latest: string;
  time?: undefined;
}

export type NoticeSchedulePoint = NoticeScheduleExactPoint | NoticeSchedulePeriodPoint;

export interface NoticeScheduleStartedSpan {
  start: NoticeSchedulePoint;
  end?: NoticeSchedulePoint;
}

export interface NoticeScheduleDeadlineSpan {
  start?: undefined;
  end: NoticeSchedulePoint;
}

export type NoticeScheduleSpan = NoticeScheduleStartedSpan | NoticeScheduleDeadlineSpan;

export interface NoticeSchedulePlace {
  text: string;
  name: string | null;
  mapTarget: { skkuId: number; spaceCd: string | null } | null;
}

export interface NoticeScheduleRrule {
  freq: NoticeScheduleFrequency;
  byDay?: NoticeScheduleWeekday[];
  until?: string;
}

export type EndlessSeries = null;

export type UnknownScheduleStatus = null;

interface NoticeScheduleEntryFields {
  id: string;
  title: string;
  status: NoticeScheduleStatus | UnknownScheduleStatus;
  rrule?: NoticeScheduleRrule;
  exdate?: string[];
  place?: NoticeSchedulePlace;
  occurrences: NoticeScheduleSpan[];
  omittedCount: number | EndlessSeries;
}

export type NoticeScheduleEntry = NoticeScheduleEntryFields & NoticeScheduleSpan;

export type NoticeScheduleItem = NoticeScheduleEntry & { parts?: NoticeScheduleEntry[] };

export type NoticeSchedulePhase = 'past' | 'ongoing' | 'upcoming';

export type NoticeScheduleFold = (typeof SCHEDULE_FOLDS)[number];

export type NoticeScreenScheduleRow =
  | { kind: 'item'; item: NoticeScheduleItem; phase: NoticeSchedulePhase }
  | { kind: 'expander'; fold: NoticeScheduleFold; hiddenCount: number; isExpanded: boolean };

export interface NoticeScheduleDay {
  otherYear: number | null;
  month: number;
  day: number;
  weekday: SundayZeroWeekday;
}

export type NoticeScheduleTenDays = 'early' | 'mid' | 'late';

export type NoticeSchedulePointLabel =
  | { kind: 'relative'; day: 'today' | 'tomorrow' | 'yesterday' }
  | { kind: 'day'; date: NoticeScheduleDay }
  | { kind: 'dayRange'; from: NoticeScheduleDay; to: NoticeScheduleDay }
  | { kind: 'month'; otherYear: number | null; month: number }
  | { kind: 'tenDays'; otherYear: number | null; month: number; tenDays: NoticeScheduleTenDays }
  | { kind: 'week'; otherYear: number | null; month: number; week: number }
  | { kind: 'lastWeek'; otherYear: number | null; month: number };

export type NoticeScheduleDateLabel =
  | NoticeSchedulePointLabel
  | { kind: 'range'; from: NoticeSchedulePointLabel; to: NoticeSchedulePointLabel }
  | { kind: 'deadline'; to: NoticeSchedulePointLabel }
  | { kind: 'repeat'; freq: NoticeScheduleFrequency; weekdays: SundayZeroWeekday[]; until: NoticeScheduleDay | null };

export type NoticeScheduleWhen =
  | { kind: 'at'; date: Exclude<NoticeScheduleDateLabel, { kind: 'range' | 'deadline' }>; time: string | null }
  | { kind: 'range'; from: NoticeSchedulePointLabel; fromTime: string | null; to: NoticeSchedulePointLabel; toTime: string | null }
  | { kind: 'deadline'; to: NoticeSchedulePointLabel; time: string | null };
