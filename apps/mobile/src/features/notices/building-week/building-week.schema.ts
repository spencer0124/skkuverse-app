// CONTRACT(skkuverse-server): skkuverse-server/docs/reference/notices-api.md ("GET /v2/notices/places"): `{ from, to, buildings: [{ building, items }] }`, one item per entry and building, with that building's `places` and every `occurrences` touching the window.
// An event announced by several notices is one item, the earliest-posted notice's; the others sit in `foldedNotices`, which this schema strips.
import { z } from 'zod';
import { openEnum, optionalText, text, tolerantArray } from '@skkuverse/shared';
import { SCHEDULE_STATUSES } from '../notice-schedule.constants';
import { oneOf, schedulePlaceSchema, schedulePointSchema } from '../notice-schedule.schema';
import type { BuildingWeek } from './building-week.types';

const buildingSchema = z.object({
  skkuId: z.number().int(),
  name: text,
  code: optionalText.transform((code) => code ?? null),
  campus: openEnum(['hssc', 'nsc']).refine((campus) => campus !== undefined),
});

const noticeSchema = z.object({
  sourceId: text,
  articleNo: z.number().int(),
  title: text,
  department: optionalText.transform((department) => department ?? null),
});

/** WHY: an occurrence with no day to place is dropped alone, as the detail's timeline drops it. */
const occurrenceSchema = z
  .object({ start: schedulePointSchema.optional(), end: schedulePointSchema.optional() })
  .refine((occurrence) => occurrence.start !== undefined || occurrence.end !== undefined);

/** WHY: an item with an unknown status, or with no readable occurrence left, is dropped alone. */
const itemSchema = z
  .object({
    notice: noticeSchema,
    itemId: text,
    title: text,
    status: oneOf(SCHEDULE_STATUSES),
    places: tolerantArray(schedulePlaceSchema, 'notices.buildingWeek.places'),
    occurrences: tolerantArray(occurrenceSchema, 'notices.buildingWeek.occurrences'),
  })
  .refine((item) => item.occurrences.length > 0);

const groupSchema = z.object({
  building: buildingSchema,
  items: tolerantArray(itemSchema, 'notices.buildingWeek.items'),
});

/** WHY: a building left with no readable item is dropped, so no marker counts a row the sheet cannot show. */
export const buildingWeekSchema = z.object({
  from: text,
  to: text,
  buildings: tolerantArray(groupSchema, 'notices.buildingWeek.buildings').transform((groups): BuildingWeek['buildings'] =>
    groups.filter((group) => group.items.length > 0),
  ),
});
