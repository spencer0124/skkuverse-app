import { z } from 'zod';
import { openEnum, tolerantArray } from '@skkuverse/shared';
import { SCHEDULE_FREQUENCIES, SCHEDULE_STATUSES, SCHEDULE_WEEKDAYS } from './notice-schedule.constants';
import type { NoticeScheduleItem, NoticeScheduleRrule } from './notice-schedule.types';

export function oneOf<const V extends readonly string[]>(values: V) {
  return z.custom<V[number]>((value) => typeof value === 'string' && values.includes(value));
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const absent = z.undefined().optional();

export const schedulePointSchema = z.union([
  z.object({ date: isoDate, latest: isoDate }),
  z.object({ date: isoDate, time: z.string().optional(), latest: absent }),
]);

const startedSpan = { start: schedulePointSchema, end: schedulePointSchema.optional() };
const deadlineSpan = { start: absent, end: schedulePointSchema };
const spanSchema = z.union([z.object(startedSpan), z.object(deadlineSpan)]);

export const schedulePlaceSchema = z.object({
  text: z.string(),
  name: z.string().nullable(),
  mapTarget: z.object({ skkuId: z.number(), spaceCd: z.string().nullable() }).nullable(),
});

const rruleSchema = z
  .object({
    freq: openEnum(SCHEDULE_FREQUENCIES),
    byDay: tolerantArray(oneOf(SCHEDULE_WEEKDAYS), 'notices.detail.schedule.byDay').optional(),
    until: isoDate.optional(),
  })
  .transform(({ freq, ...rule }): NoticeScheduleRrule | undefined => (freq === undefined ? undefined : { freq, ...rule }));

const wireEntrySubset = {
  id: z.string(),
  title: z.string(),
  status: openEnum(SCHEDULE_STATUSES).transform((status) => status ?? null),
  rrule: rruleSchema.optional(),
  exdate: tolerantArray(isoDate, 'notices.detail.schedule.exdate').optional(),
  place: schedulePlaceSchema.optional(),
  occurrences: tolerantArray(spanSchema, 'notices.detail.schedule.occurrences'),
  omittedCount: z.number().int().min(0).nullable(),
};

const startedEntry = z.object({ ...wireEntrySubset, ...startedSpan });
const deadlineEntry = z.object({ ...wireEntrySubset, ...deadlineSpan, rrule: absent });
const entrySchema = z.union([startedEntry, deadlineEntry]);
const parts = { parts: tolerantArray(entrySchema, 'notices.detail.schedule.parts').optional() };
const itemSchema = z.union([startedEntry.extend(parts), deadlineEntry.extend(parts)]);

export const noticeScheduleSchema = tolerantArray(itemSchema, 'notices.detail.schedule')
  .nullable()
  .catch(null)
  .transform((items): NoticeScheduleItem[] | null => (items === null || items.length === 0 ? null : items));
