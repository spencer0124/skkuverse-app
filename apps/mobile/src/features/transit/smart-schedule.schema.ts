import { z } from 'zod';
import { finiteNumber, openEnum, text } from '@skkuverse/shared';
import { linkActionSchema, optionalStringKeepingEmptySchema, servedList, wholeList, type ServedList } from './transit.schema';
import { ISO_WEEKDAYS } from './schedule/week.rules';
import type { DaySchedule, ScheduleEntry, ScheduleNotice, SmartSchedule } from './transit.types';

const noticeSchema = z
  .object({
    style: openEnum(['info', 'warning', 'ai'], 'info'),
    text: z.string(),
    source: z.string(),
    link: linkActionSchema.optional().catch(undefined),
  })
  .transform(({ link, ...notice }) => ({ ...notice, ...(link && { link }) }) satisfies ScheduleNotice);

const etaSchema = z.object({
  source: openEnum(['live', 'frozen', 'predicted', 'unknown'], 'unknown'),
  updatedAt: text,
}) satisfies z.ZodType<NonNullable<ScheduleEntry['eta']>>;

const stopTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
  .nullable();

const stopTimesSchema = wholeList(stopTimeSchema, 'bus.schedule.stopTimes');

const startsAtRunTime = (
  stopTimes: (string | null)[] | undefined,
  time: string,
): stopTimes is NonNullable<ScheduleEntry['stopTimes']> => stopTimes?.[0] === time;

const entrySchema = z
  .object({
    index: finiteNumber,
    time: z.string(),
    routeType: z.string(),
    busCount: finiteNumber.catch(1),
    notes: optionalStringKeepingEmptySchema,
    stopTimes: stopTimesSchema.optional().catch(undefined),
    eta: etaSchema.optional().catch(undefined),
    crowding: openEnum(['unknown', 'spacious', 'crowded', 'full'], 'unknown'),
  })
  .transform(
    ({ notes, stopTimes, eta, ...entry }) =>
      ({
        ...entry,
        ...(notes !== undefined && { notes }),
        ...(startsAtRunTime(stopTimes, entry.time) && { stopTimes }),
        ...(eta && { eta }),
      }) satisfies ScheduleEntry,
  );

const NOTICES: ServedList = { where: 'bus.schedule.notices' };
const ENTRIES: ServedList = { where: 'bus.schedule.entries', keepsCache: true };

const daySchema = z
  .object({
    date: z.string(),
    dayOfWeek: z.literal(ISO_WEEKDAYS),
    display: z.string(),
    label: optionalStringKeepingEmptySchema,
    notices: servedList(noticeSchema, NOTICES),
    schedule: servedList(entrySchema, ENTRIES),
  })
  .transform(({ label, ...day }) => ({ ...day, ...(label !== undefined && { label }) }) satisfies DaySchedule);

export const smartScheduleSchema = z
  .object({
    serviceId: z.string(),
    status: z.string(),
    from: optionalStringKeepingEmptySchema,
    selectedDate: optionalStringKeepingEmptySchema,
    days: servedList(daySchema, { where: 'bus.schedule.days', keepsCache: true, inner: { schedule: { ...ENTRIES, item: entrySchema } } }),
    resumeDate: optionalStringKeepingEmptySchema,
    message: optionalStringKeepingEmptySchema,
  })
  .transform(
    ({ from, selectedDate, resumeDate, message, ...schedule }) =>
      ({
        ...schedule,
        ...(from !== undefined && { from }),
        ...(selectedDate !== undefined && { selectedDate }),
        ...(resumeDate !== undefined && { resumeDate }),
        ...(message !== undefined && { message }),
      }) satisfies SmartSchedule,
  );
