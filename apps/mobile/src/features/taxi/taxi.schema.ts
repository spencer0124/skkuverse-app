import { z } from 'zod';
import { finiteNumber, parseOrThrow, parsedBy, text, tolerantArray } from '@skkuverse/shared';
import { OTHER_PLACE_GROUP } from './taxi.constants';
import type { TaxiComment, TaxiParticipant, TaxiPlace, TaxiPost, TaxiServedPlace } from './taxi.types';

function toMillisOf(raw: unknown): number | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const toMillis: unknown = Reflect.get(raw, 'toMillis');
  if (typeof toMillis !== 'function') return null;
  const millis: unknown = Reflect.apply(toMillis, raw, []);
  return typeof millis === 'number' && Number.isFinite(millis) ? millis : null;
}

const timestamp = parsedBy(toMillisOf);

const placeId = z.string().regex(/^[a-z0-9-]{1,40}$/);

const placeSchema = z
  .object({ group: placeId, label: text.nullable(), detail: text })
  .refine((place) => (place.group === OTHER_PLACE_GROUP) === (place.label === null))
  .transform((place) => place satisfies TaxiPlace);

const servedPlaceSchema = z.object({ id: placeId, label: text }).transform((place) => place satisfies TaxiServedPlace);

export const taxiPlaceListSchema = z.object({ places: tolerantArray(servedPlaceSchema, 'taxi.places') });

const participantSchema = z.object({ uid: text, tag: z.string().catch('') }) satisfies z.ZodType<TaxiParticipant>;

export const taxiPostSchema = z
  .object({
    id: text,
    authorUid: text,
    authorTag: z.string().catch(''),
    from: placeSchema,
    to: placeSchema,
    departAt: timestamp,
    note: z.string().catch(''),
    participantUids: tolerantArray(text, 'taxi.participantUids'),
    participants: tolerantArray(participantSchema, 'taxi.participants'),
    closedByAuthor: z.boolean().catch(false),
    commentCount: finiteNumber.catch(0),
  })
  .transform((post) => post satisfies TaxiPost);

export const taxiCommentSchema = z
  .object({
    id: text,
    authorUid: z.string().nullable().catch(null),
    authorTag: z.string().catch(''),
    text: z.string().catch(''),
    deleted: z.boolean().catch(false),
    createdAt: timestamp,
  })
  .transform((comment) => comment satisfies TaxiComment);

export function parseTaxiPosts(rows: readonly unknown[]): TaxiPost[] {
  return parseOrThrow(tolerantArray(taxiPostSchema, 'taxi.posts'), rows, 'taxiPosts');
}

export function parseTaxiPost(row: unknown): TaxiPost | null {
  const result = taxiPostSchema.safeParse(row);
  return result.success ? result.data : null;
}

export function parseTaxiComments(rows: readonly unknown[]): TaxiComment[] {
  return parseOrThrow(tolerantArray(taxiCommentSchema, 'taxi.comments'), rows, 'taxiComments');
}
