import { z } from 'zod';
import { CAMPUSES, openEnum, text, tolerantArray, type LatLng, type LocalizedText } from '@skkuverse/shared';
import { toLatLng } from '../geometry.rules';
import { listOf, maybeNumber, maybeString, numberOr, requiredNumber } from '../map.schema';
import { FACILITY_KINDS } from './building.constants';
import type {
  Accessibility,
  Building,
  BuildingConnection,
  BuildingDetail,
  BuildingFacility,
  BuildingImage,
  BuildingSearchResult,
  CampusCounts,
  FloorInfo,
  FloorSpace,
  SearchCounts,
  SearchFacilityHit,
  SearchSpaceItem,
  SpaceGroup,
} from './building.types';

const stringOrEmpty = z.string().catch('');

function orDefaults<S extends z.ZodObject>(shape: S) {
  return shape.catch(() => shape.parse({}));
}

function noneIfFalsy<S extends z.ZodType>(schema: S) {
  return z.union([z.literal(['', 0, false]).nullish().transform(() => undefined), schema]);
}

const localizedText = orDefaults(
  z.object({ ko: stringOrEmpty, en: stringOrEmpty }),
) satisfies z.ZodType<LocalizedText>;

function toBuildingPosition(raw: unknown): LatLng | null {
  const point = toLatLng(raw);
  return point && (point.lat !== 0 || point.lng !== 0) ? point : null;
}

const imageSchema = z.object({ url: text, filename: stringOrEmpty }) satisfies z.ZodType<BuildingImage>;

const accessibilitySchema = orDefaults(
  z.object({ elevator: z.boolean().catch(false), toilet: z.boolean().catch(false) }),
) satisfies z.ZodType<Accessibility>;

const buildingSchema = z
  .object({
    _id: requiredNumber,
    buildNo: maybeString,
    displayNo: maybeString,
    campus: openEnum(CAMPUSES, 'hssc'),
    campusLabel: stringOrEmpty,
    name: localizedText,
    description: noneIfFalsy(localizedText),
    location: z.object({ coordinates: z.unknown().optional().transform(toBuildingPosition) }).optional().catch(undefined),
    image: imageSchema.optional().catch(undefined),
    accessibility: noneIfFalsy(accessibilitySchema),
    attachments: tolerantArray(z.unknown(), 'building.attachments').catch(() => []),
  })
  .transform(
    ({ _id, location, ...building }): Building => ({
      skkuId: _id,
      ...building,
      position: location?.coordinates ?? undefined,
    }),
  );

const floorSpaceSchema = z.object({
  spaceCd: stringOrEmpty,
  name: localizedText,
  conspaceCd: maybeString,
}) satisfies z.ZodType<FloorSpace>;

const floorSchema = z.object({
  floor: localizedText,
  departments: listOf(text, 'building.floor.departments').catch(() => []),
  spaces: listOf(floorSpaceSchema, 'building.floor.spaces'),
}) satisfies z.ZodType<FloorInfo>;

const nullableText = z
  .string()
  .nullish()
  .transform((value) => (value ? value : null))
  .catch(null);

const facilityKind = openEnum(FACILITY_KINDS, 'other');

const facilitySchema = z.object({
  id: text,
  kind: facilityKind,
  label: localizedText,
  name: localizedText,
  floor: nullableText,
  spaceCd: nullableText,
}) satisfies z.ZodType<BuildingFacility>;

const connectionSchema = z.object({
  targetSkkuId: requiredNumber,
  targetBuildNo: maybeString,
  targetDisplayNo: maybeString,
  targetName: localizedText,
  fromFloor: localizedText,
  toFloor: localizedText,
}) satisfies z.ZodType<BuildingConnection>;

export const buildingDetailSchema = z.object({
  building: buildingSchema,
  floors: listOf(floorSchema, 'building.floors'),
  connections: listOf(connectionSchema, 'building.connections'),
  facilities: listOf(facilitySchema, 'building.facilities').catch(() => []),
}) satisfies z.ZodType<BuildingDetail>;

const searchSpaceItemSchema = z.object({
  spaceCd: stringOrEmpty,
  name: localizedText,
  floor: localizedText,
}) satisfies z.ZodType<SearchSpaceItem>;

const searchFacilityHitSchema = z.object({
  id: text,
  kind: facilityKind,
  label: localizedText,
  name: localizedText,
  floor: localizedText,
  spaceCd: nullableText,
}) satisfies z.ZodType<SearchFacilityHit>;

const spaceGroupSchema = z.object({
  skkuId: maybeNumber,
  buildNo: stringOrEmpty,
  displayNo: maybeString,
  campus: openEnum(CAMPUSES).transform((campus) => campus ?? null),
  campusLabel: stringOrEmpty,
  buildingName: localizedText,
  items: listOf(searchSpaceItemSchema, 'building.search.spaces.items'),
}) satisfies z.ZodType<SpaceGroup>;

const campusCountsSchema = orDefaults(z.object({ hssc: numberOr(0), nsc: numberOr(0), total: maybeNumber })).transform(
  ({ hssc, nsc, total }): CampusCounts => ({ hssc, nsc, total: total ?? hssc + nsc }),
);

const searchCountsSchema = orDefaults(
  z.object({ building: campusCountsSchema, space: campusCountsSchema }),
) satisfies z.ZodType<SearchCounts>;

export const buildingSearchSchema = z
  .object({
    meta: z.object({
      keyword: stringOrEmpty,
      buildingCount: numberOr(0),
      spaceCount: numberOr(0),
      facilityCount: numberOr(0),
      counts: searchCountsSchema,
    }),
    data: z.object({
      buildings: listOf(buildingSchema, 'building.search.buildings'),
      spaces: listOf(spaceGroupSchema, 'building.search.spaces'),
      facilities: listOf(searchFacilityHitSchema, 'building.search.facilities'),
    }),
  })
  .transform(({ meta, data }): BuildingSearchResult => ({ ...meta, ...data }));
