import { z } from 'zod';
import { CAMPUSES, openEnum, parseActionType, text, tolerantArray, type LatLng } from '@skkuverse/shared';
import type { LinkAction, TransitLine } from './transit.types';

export const nullableTextSchema = text.nullable().catch(null);

export const optionalStringKeepingEmptySchema = z.string().optional().catch(undefined);

export const campusSchema = openEnum(CAMPUSES).transform((campus) => campus ?? null);

const hex6Schema = z.string().regex(/^[0-9A-Fa-f]{6}$/);

export const subwayLineSchema = z.object({
  code: text,
  name: text,
  color: hex6Schema,
  marker: z.object({ text, color: hex6Schema }),
}) satisfies z.ZodType<TransitLine>;

export const linkActionSchema = z.object({
  actionType: z
    .unknown()
    .transform(parseActionType)
    .refine((type) => type !== 'unknown'),
  actionValue: text,
}) satisfies z.ZodType<LinkAction>;

export const instantSchema = z.string().transform(Date.parse).pipe(z.number());

export const nullableInstantSchema = instantSchema.nullable().catch(null);

export const integerSchema = z.number().refine(Number.isInteger);

export const stationIndexSchema = integerSchema.min(0);

export const latLngSchema = z.object({ lat: z.number(), lng: z.number() }) satisfies z.ZodType<LatLng>;

export const envelopeMetaSchema = z.unknown().pipe(z.object({ serverNow: nullableInstantSchema }).catch({ serverNow: null }));

export function wholeList<T extends z.ZodType>(item: T, where: string, minLength = 1) {
  return z
    .custom<unknown[]>((raw) => Array.isArray(raw) && raw.length >= minLength && raw.every((each) => item.safeParse(each).success))
    .pipe(tolerantArray(item, where));
}

const isObject = (raw: unknown): raw is object => raw !== null && typeof raw === 'object';

const readArrayAsNoFields = (raw: unknown) => (Array.isArray(raw) ? {} : raw);

function listItem<T extends z.ZodType>(item: T) {
  return z.preprocess(readArrayAsNoFields, item);
}

export interface ServedList {
  where: string;
  keepsCache?: boolean;
  inner?: Record<string, ServedList & { item: z.ZodType }>;
}

function listShape({ where, keepsCache = false }: ServedList) {
  return z.preprocess(
    (raw) => (keepsCache || Array.isArray(raw) ? raw : null),
    z.custom<unknown[]>(Array.isArray, `${where}: not a list`).nullish(),
  );
}

const everyItemDropped = (where: string) => `${where}: every served item dropped`;

function readsAtLeastOneItem(item: z.ZodType, list: ServedList) {
  const each = listItem(item);
  return (items: unknown[] | null | undefined) =>
    !list.keepsCache || !items?.length || items.some((raw) => each.safeParse(raw).success);
}

function innerListsOf(inner: Record<string, ServedList & { item: z.ZodType }>) {
  const shapes = Object.entries(inner).map(([key, { item, ...list }]) => [
    key,
    listShape(list).refine(readsAtLeastOneItem(item, list), everyItemDropped(list.where)),
  ]);
  const lists = listItem(z.object(Object.fromEntries(shapes)));
  return (items: readonly unknown[] | null | undefined, ctx: z.RefinementCtx) => {
    items?.forEach((raw, index) => {
      if (!isObject(raw)) return;
      for (const issue of lists.safeParse(raw).error?.issues ?? []) {
        ctx.addIssue({ code: 'custom', message: issue.message, path: [index, ...issue.path] });
      }
    });
  };
}

export function servedList<T extends z.ZodType>(item: T, list: ServedList) {
  return listShape(list)
    .superRefine(innerListsOf(list.inner ?? {}))
    .transform((items) => ({ served: items?.length ?? 0, read: items ?? [] }))
    .pipe(z.object({ served: z.number(), read: tolerantArray(listItem(item), list.where) }))
    .refine(({ served, read }) => !list.keepsCache || !served || read.length > 0, everyItemDropped(list.where))
    .transform(({ read }) => read);
}
