import { z } from 'zod';
import { openEnum, openUnionArray, text, tolerantArray } from '@skkuverse/shared';
import { campusSchema, linkActionSchema, nullableTextSchema, subwayLineSchema } from './transit.schema';
import type { TransitGroup, TransitIcon, TransitLayout, TransitRowItem, TransitSection } from './transit.types';

const iconSchema = z.object({ type: text, color: text, text: z.string() }) satisfies z.ZodType<TransitIcon>;

const rowFields = {
  id: text,
  title: text,
  subtitle: nullableTextSchema,
  action: linkActionSchema,
};

const rowSchemas = {
  bus: z
    .object({ ...rowFields, groupId: text, icon: iconSchema, mark: nullableTextSchema })
    .transform(({ mark, ...row }) => ({ kind: 'bus', ...row, ...(mark !== null && { mark }) }) satisfies TransitRowItem),
  subway: z
    .object({
      ...rowFields,
      stationId: text,
      lines: tolerantArray(subwayLineSchema, 'transit.lines')
        .catch([])
        .refine((lines) => lines.length > 0),
    })
    .transform((row) => ({ kind: 'subway', ...row }) satisfies TransitRowItem),
  link: z
    .object({ ...rowFields, icon: iconSchema })
    .transform((row) => ({ kind: 'link', ...row }) satisfies TransitRowItem),
};

const groupSchema = z
  .object({
    id: text,
    title: text,
    subtitle: nullableTextSchema,
    icon: iconSchema,
    initialState: openEnum(['collapsed', 'expanded'], 'collapsed'),
    items: openUnionArray('kind', rowSchemas, 'transit.groupItems').refine((items) => items.length > 0),
  })
  .transform(
    ({ items: [first, ...rest], ...group }) =>
      ({ kind: 'group', ...group, items: [first, ...rest] }) satisfies TransitGroup,
  );

const sectionSchema = z
  .object({
    id: text,
    title: nullableTextSchema,
    campus: campusSchema,
    items: openUnionArray('kind', { ...rowSchemas, group: groupSchema }, 'transit.items').refine((items) => items.length > 0),
  })
  .transform(
    ({ items: [first, ...rest], ...section }) =>
      ({ type: 'item_list', ...section, items: [first, ...rest] }) satisfies TransitSection,
  );

export const transitLayoutSchema = z.object({
  version: z.number(),
  sections: openUnionArray('type', { item_list: sectionSchema }, 'transit.sections'),
}) satisfies z.ZodType<TransitLayout>;
