import { z } from 'zod';
import { openEnum, openUnionArray, text, tolerantArray } from '@skkuverse/shared';
import {
  campusSchema,
  integerSchema,
  latLngSchema,
  nullableInstantSchema,
  nullableTextSchema,
  subwayLineSchema,
} from '../transit.schema';
import type { ArrivalStatus } from '../transit.types';
import type {
  SubwayArrivals,
  SubwayArrivalsMeta,
  SubwayDirection,
  SubwayLineArrivals,
  SubwayStation,
  SubwayTrain,
} from './subway.types';
import { leftSideFirst } from './track.rules';

const STANDING_HERE = 0;
const APPROACHING_HERE = 1;

function hasLeft(stopsAway: number, status: ArrivalStatus): boolean {
  return stopsAway === STANDING_HERE && status !== 'arriving';
}

function isApproachingHere(stopsAway: number, status: ArrivalStatus): boolean {
  return stopsAway <= APPROACHING_HERE && status === 'arriving';
}

function isOnTrack(stopsAway: number | null, status: ArrivalStatus, isExpress: boolean): boolean {
  if (stopsAway === null) return true;
  if (hasLeft(stopsAway, status)) return false;
  return !isExpress || isApproachingHere(stopsAway, status);
}

function arrivalOrOriginDeparture(
  expectedArrivalAt: number | null,
  scheduledArrivalAt: number | null,
  scheduledDepartureAt: number | null,
): number | null {
  return expectedArrivalAt ?? scheduledArrivalAt ?? scheduledDepartureAt;
}

const trainSchema = z
  .object({
    trainNo: text,
    headsign: text,
    isExpress: z.boolean().catch(false),
    expectedArrivalAt: nullableInstantSchema,
    scheduledArrivalAt: nullableInstantSchema,
    scheduledDepartureAt: nullableInstantSchema,
    basis: openEnum(['provider', 'estimate', 'timetable', 'unknown'], 'unknown'),
    status: openEnum(['arriving', 'enRoute', 'waitingToDepart', 'scheduled', 'unknown'], 'unknown'),
    stopsAway: integerSchema.min(0).nullable().catch(null),
    isFirstRun: z.boolean().catch(false),
    isLastRun: z.boolean().catch(false),
  })
  .transform(({ expectedArrivalAt, scheduledArrivalAt, scheduledDepartureAt, ...train }, ctx) => {
    const arrivalAt = arrivalOrOriginDeparture(expectedArrivalAt, scheduledArrivalAt, scheduledDepartureAt);
    if (arrivalAt === null) {
      ctx.addIssue({ code: 'custom', message: 'no arrival time' });
      return z.NEVER;
    }
    return { ...train, arrivalAt, onTrack: isOnTrack(train.stopsAway, train.status, train.isExpress) } satisfies SubwayTrain;
  });

const directionFields = {
  name: text,
  nextStation: z.object({ name: nullableTextSchema }).catch({ name: null }),
  trains: tolerantArray(trainSchema, 'subway.trains')
    .catch([])
    .transform((trains) => trains.sort((a, b) => a.arrivalAt - b.arrivalAt)),
};

const directionSchemas = {
  up: z.object({ direction: z.literal('up'), ...directionFields }),
  down: z.object({ direction: z.literal('down'), ...directionFields }),
};

const lineArrivalsSchema = z.object({
  line: subwayLineSchema,
  directions: openUnionArray('direction', directionSchemas, 'subway.directions')
    .catch([])
    .transform((directions) =>
      directions
        .map(({ nextStation, ...direction }) => ({ ...direction, nextStationName: nextStation.name }) satisfies SubwayDirection)
        .sort(leftSideFirst),
    )
    .refine((directions) => directions.length > 0),
}) satisfies z.ZodType<SubwayLineArrivals>;

const unservedLinesSchema = z.custom<never[]>((raw) => Array.isArray(raw) && raw.length === 0);

const readableLinesSchema = tolerantArray(lineArrivalsSchema, 'subway.lines').refine(
  (lines) => lines.length > 0,
  'subway arrivals: no readable line',
);

const linesSchema = z.union([unservedLinesSchema, readableLinesSchema]);

export const subwayArrivalsSchema = z
  .object({
    station: z.object({ id: text, name: text, coords: latLngSchema.nullable().catch(null) }),
    lines: linesSchema,
  })
  .transform(
    ({ station, lines }) => ({ stationId: station.id, stationName: station.name, coords: station.coords, lines }) satisfies SubwayArrivals,
  );

const stationSchema = z.object({
  id: text,
  title: text,
  campus: campusSchema,
  lines: tolerantArray(subwayLineSchema, 'subway.stations.lines').catch([]),
  coords: latLngSchema.nullable().catch(null),
}) satisfies z.ZodType<SubwayStation>;

export const subwayStationsSchema = z
  .object({ stations: tolerantArray(stationSchema, 'subway.stations').catch([]) })
  .catch({ stations: [] })
  .transform(({ stations }) => stations);

export const subwayArrivalsMetaSchema = z
  .object({ serverNow: nullableInstantSchema })
  .catch({ serverNow: null })
  .transform(({ serverNow }): SubwayArrivalsMeta => (serverNow === null ? {} : { serverNowMs: serverNow }));
