// WHY: the draft of `GET /v2/notices/places?date=`: `{ date, buildings: [{ building, items }] }`, one item per notice, item and building, with `places` that item's places in that building.
import { z } from 'zod';
import { openEnum, optionalText, text, tolerantArray } from '@skkuverse/shared';
import { SCHEDULE_STATUSES } from '../notice-schedule.constants';
import { oneOf, schedulePlaceSchema, schedulePointSchema } from '../notice-schedule.schema';
import type { BuildingDay } from './building-day.types';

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

/** WHY: an item with an unknown status or with no day to place is dropped alone, as the detail's timeline drops it. */
const itemSchema = z
  .object({
    notice: noticeSchema,
    itemId: text,
    title: text,
    status: oneOf(SCHEDULE_STATUSES),
    start: schedulePointSchema.optional(),
    end: schedulePointSchema.optional(),
    places: tolerantArray(schedulePlaceSchema, 'notices.buildingDay.places'),
  })
  .refine((item) => item.start !== undefined || item.end !== undefined);

const groupSchema = z.object({
  building: buildingSchema,
  items: tolerantArray(itemSchema, 'notices.buildingDay.items'),
});

/** WHY: a building left with no readable item is dropped, so no marker counts a row the sheet cannot show. */
export const buildingDaySchema = z.object({
  date: text,
  buildings: tolerantArray(groupSchema, 'notices.buildingDay.buildings').transform((groups): BuildingDay['buildings'] =>
    groups.filter((group) => group.items.length > 0),
  ),
});
