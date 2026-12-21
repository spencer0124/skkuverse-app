import { z } from 'zod';
import { tolerantArray } from '@skkuverse/shared';
import { SCHEDULE_FREQUENCIES, SCHEDULE_STATUSES, SCHEDULE_WEEKDAYS } from './notice-schedule.constants';
import type { NoticeScheduleItem } from './notice-schedule.types';

export function oneOf<const V extends readonly string[]>(values: V) {
  return z.custom<V[number]>((value) => typeof value === 'string' && values.includes(value));
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const schedulePointSchema = z.object({ date: isoDate, time: z.string().optional(), latest: isoDate.optional() });
const span = { start: schedulePointSchema.optional(), end: schedulePointSchema.optional() };

export const schedulePlaceSchema = z.object({
  text: z.string(),
  name: z.string().nullable(),
  mapTarget: z.object({ skkuId: z.number(), spaceCd: z.string().nullable() }).nullable(),
});

const entryShape = {
  id: z.string(),
  title: z.string(),
  status: oneOf(SCHEDULE_STATUSES),
  ...span,
  rrule: z
    .object({
      freq: oneOf(SCHEDULE_FREQUENCIES),
      byDay: tolerantArray(oneOf(SCHEDULE_WEEKDAYS), 'notices.detail.schedule.byDay').optional(),
      until: isoDate.optional(),
    })
    .optional(),
  exdate: tolerantArray(isoDate, 'notices.detail.schedule.exdate').optional(),
  place: schedulePlaceSchema.optional(),
  places: tolerantArray(schedulePlaceSchema, 'notices.detail.schedule.places').optional(),
  occurrences: tolerantArray(z.object(span), 'notices.detail.schedule.occurrences'),
  omittedCount: z.number().int().min(0).nullable(),
};

function hasDay(entry: { start?: unknown; end?: unknown; rrule?: unknown }): boolean {
  return entry.start !== undefined || (entry.end !== undefined && entry.rrule === undefined);
}

const entrySchema = z.object(entryShape).refine(hasDay);
const itemSchema = z
  .object({ ...entryShape, parts: tolerantArray(entrySchema, 'notices.detail.schedule.parts').optional() })
  .refine(hasDay);

export const noticeScheduleSchema = tolerantArray(itemSchema, 'notices.detail.schedule')
  .nullable()
  .catch(null)
  .transform((items): NoticeScheduleItem[] | null => (items === null || items.length === 0 ? null : items));
