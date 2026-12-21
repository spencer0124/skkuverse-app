import { z } from 'zod';
import { CAMPUSES, openEnum, openUnionArray, parseActionType, parseMiniAppTarget, text, tolerantArray } from '@skkuverse/shared';
import { toLatLng, toLine, toRings } from './geometry.rules';
import { fieldBearingData, i18nText, maybeNumber, numberOr, required, requiredI18n, timestamp } from './map.schema';
import type { MapOverlay, MarkerAction, MarkerField, MarkerTap, OpeningWindow } from './overlay.types';

const LOCATION_ACCURACIES = ['exact', 'area'] as const;
const ACTION_STYLES = ['primary', 'secondary'] as const;
const ABSOLUTE_HTTP_URL = /^https?:\/\//i;

const openingWindowSchema = z.object({
  startAt: timestamp,
  endAt: timestamp.nullish().transform((end) => end ?? null),
  label: i18nText,
}) satisfies z.ZodType<OpeningWindow>;

const openingWindowsSchema = tolerantArray(openingWindowSchema, 'map.overlays.hours');

const hoursSchema = z
  .unknown()
  .optional()
  .transform((raw, ctx): OpeningWindow[] => {
    if (raw === undefined || raw === null) return [];
    const windows = openingWindowsSchema.safeParse(raw);
    if (!windows.success || (windows.data.length === 0 && Array.isArray(raw) && raw.length > 0)) {
      ctx.addIssue({ code: 'custom', message: 'map.overlays.hours has no readable window' });
      return z.NEVER;
    }
    return windows.data;
  });

const fieldSchema = z.object({ label: requiredI18n, value: requiredI18n }) satisfies z.ZodType<MarkerField>;

const actionSchema = z
  .object({
    id: text,
    label: requiredI18n,
    actionType: z.unknown().optional().transform(parseActionType),
    actionValue: text,
    style: openEnum(ACTION_STYLES),
  })
  .refine(({ actionType, actionValue }) => actionType !== 'miniapp' || parseMiniAppTarget(actionValue) !== null)
  .refine(({ actionType, actionValue }) => actionType !== 'webview' || ABSOLUTE_HTTP_URL.test(actionValue))
  .transform(({ style, ...action }): MarkerAction => ({ ...action, ...(style ? { style } : {}) }));

const tapSchema = z
  .union([
    z.object({ kind: z.literal('chip'), chipId: text }),
    z.object({ kind: z.union([z.literal('skku_building'), z.literal('event')]), placeId: text }),
  ])
  .nullable()
  .catch(null) satisfies z.ZodType<MarkerTap | null>;

const facetMembershipSchema = z
  .record(z.string(), z.unknown())
  .catch(() => ({}))
  .transform((membership) =>
    Object.fromEntries(
      Object.entries(membership).flatMap(([facetId, ids]) =>
        Array.isArray(ids) ? [[facetId, ids.filter((id): id is string => typeof id === 'string')]] : [],
      ),
    ),
  );

const orderByOptionSchema = z
  .record(z.string(), maybeNumber)
  .catch(() => ({}))
  .transform((orders) =>
    Object.fromEntries(Object.entries(orders).filter((entry): entry is [string, number] => entry[1] !== undefined)),
  );

const overlayBase = {
  id: text,
  layerId: text,
  campus: required(openEnum(CAMPUSES)),
  text: requiredI18n,
  subtitle: i18nText,
  hours: hoursSchema,
  fields: tolerantArray(fieldSchema, 'map.overlays.fields').catch(() => []),
  actions: tolerantArray(actionSchema, 'map.overlays.actions').catch(() => []),
  order: numberOr(0),
  facets: facetMembershipSchema,
  orderByOption: orderByOptionSchema,
  tap: tapSchema,
};

const geometry = <T>(type: string, read: (coordinates: unknown) => T | null) =>
  z.object({
    type: z.literal(type),
    coordinates: required<T>(z.unknown().optional().transform(read)),
  });

const markerSchema = z
  .object({
    ...overlayBase,
    kind: z.literal('marker'),
    geometry: geometry('Point', toLatLng),
    pinPriority: numberOr(0),
    locationAccuracy: openEnum(LOCATION_ACCURACIES, 'exact'),
  })
  .transform(({ geometry: { coordinates }, ...marker }): MapOverlay => ({ ...marker, ...coordinates }));

const polygonSchema = z
  .object({ ...overlayBase, kind: z.literal('polygon'), geometry: geometry('Polygon', toRings) })
  .transform(({ geometry: { coordinates }, ...zone }): MapOverlay => ({ ...zone, rings: coordinates }));

const pathSchema = z
  .object({ ...overlayBase, kind: z.literal('path'), geometry: geometry('LineString', toLine) })
  .transform(({ geometry: { coordinates }, ...path }): MapOverlay => ({ ...path, line: coordinates }));

const OVERLAY_KINDS = { marker: markerSchema, polygon: polygonSchema, path: pathSchema } satisfies Record<
  MapOverlay['kind'],
  z.ZodType
>;

export const mapOverlaysSchema = fieldBearingData.transform((data, ctx): MapOverlay[] => {
  const overlays = openUnionArray('kind', OVERLAY_KINDS, 'map.overlays')
    .nullish()
    .safeParse(data.overlays);
  if (!overlays.success) {
    ctx.addIssue({ code: 'custom', message: 'map.overlays is not a list' });
    return z.NEVER;
  }
  return overlays.data ?? [];
});
