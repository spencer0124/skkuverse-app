import { z } from 'zod';
import { finiteNumber, openEnum, openUnionArray, optionalText, parsedBy, text, tolerantArray } from '@skkuverse/shared';
import {
  integerSchema,
  latLngSchema,
  optionalStringKeepingEmptySchema,
  servedList,
  wholeList,
  type ServedList,
} from './transit.schema';
import type {
  BoardingStop,
  BusGroup,
  BusGroupVisibility,
  BusService,
  RealtimeDirection,
  RealtimeScreenConfig,
  RealtimeStation,
  RefreshTarget,
  RouteBadge,
  ScheduleScreenConfig,
  SequenceStop,
  ServiceRefresh,
  StopMap,
  StopMapMarker,
  StopMapPath,
  StopMapWalkEnds,
  TransferLine,
} from './transit.types';
import { STOP_END } from './schedule/boarding-map.rules';

const visibilitySchema = z
  .object({ type: z.literal('dateRange'), from: z.string(), until: z.string() })
  .transform(({ from, until }): BusGroupVisibility => ({ type: 'dateRange', from, until }))
  .catch({ type: 'always' });

const cardTextSchema = z.string().catch('');

const cardSchema = z
  .object({ themeColor: cardTextSchema, iconType: cardTextSchema, busTypeText: cardTextSchema })
  .catch({ themeColor: '', iconType: '', busTypeText: '' });

const featuresSchema = tolerantArray(
  z.custom<Record<string, unknown>>((raw) => raw !== null && typeof raw === 'object'),
  'bus.features',
).catch([]);

const transferLineSchema = z.object({ line: z.string(), color: z.string() }) satisfies z.ZodType<TransferLine>;

const TRANSFER_LINES: ServedList = { where: 'bus.transferLines' };

const realtimeStationSchema = z
  .object({
    index: finiteNumber,
    name: z.string(),
    subtitle: optionalStringKeepingEmptySchema,
    stationNumber: optionalStringKeepingEmptySchema,
    directionId: optionalText,
    isFirstStation: z.boolean().catch(false),
    isLastStation: z.boolean().catch(false),
    isRotationStation: z.boolean().catch(false),
    isPassThrough: z.boolean().catch(false),
    isAlightOnly: z.boolean().catch(false),
    stopId: optionalText,
    transferLines: servedList(transferLineSchema, TRANSFER_LINES),
  })
  .transform(
    ({ subtitle, stationNumber, directionId, stopId, ...station }) =>
      ({
        ...station,
        ...(subtitle !== undefined && { subtitle }),
        ...(stationNumber !== undefined && { stationNumber }),
        ...(directionId && { directionId }),
        ...(stopId && { stopId }),
      }) satisfies RealtimeStation,
  );

const realtimeDirectionSchema = z.object({
  id: text,
  label: text,
  fromIndex: integerSchema,
  toIndex: integerSchema,
}) satisfies z.ZodType<RealtimeDirection>;

const realtimeScreenSchema = z
  .object({
    stations: servedList(realtimeStationSchema, { where: 'bus.stations' }),
    liveEndpoint: optionalText,
    directions: servedList(realtimeDirectionSchema, { where: 'bus.directions' }),
    refreshInterval: finiteNumber.catch(15),
    lastStationIndex: finiteNumber.optional().catch(undefined),
    isLoop: z.boolean().catch(false),
    capabilities: z
      .object({ plateNumber: z.boolean().catch(true), lowFloor: z.boolean().catch(false) })
      .catch({ plateNumber: true, lowFloor: false }),
    features: featuresSchema,
  })
  .transform(
    ({ liveEndpoint, lastStationIndex, capabilities, ...screen }) =>
      ({
        ...(liveEndpoint && { liveEndpoint }),
        ...screen,
        lastStationIndex: lastStationIndex ?? Math.max(0, screen.stations.length - 1),
        hasPlates: capabilities.plateNumber,
        hasLowFloor: capabilities.lowFloor,
      }) satisfies RealtimeScreenConfig,
  );

const stopMapMarkerSchemas = {
  subwayExit: z
    .object({ id: text, label: text, number: integerSchema, coords: latLngSchema })
    .transform((marker) => ({ kind: 'subwayExit', ...marker }) satisfies StopMapMarker),
};

const joinsStopToMarker = (ends: { from: string; to: string }): ends is StopMapWalkEnds =>
  (ends.from === STOP_END) !== (ends.to === STOP_END);

const stopMapPathSchemas = {
  walk: z
    .object({ from: text, to: text, points: wholeList(latLngSchema, 'bus.stopMap.points', 2) })
    .refine(joinsStopToMarker)
    .transform(
      ({ points: [start, next, ...rest], ...ends }) =>
        ({ kind: 'walk', ...ends, points: [start, next, ...rest] }) satisfies StopMapPath,
    ),
};

const stopMapSchema = z.object({
  markers: openUnionArray('kind', stopMapMarkerSchemas, 'bus.stopMap.markers').catch([]),
  paths: openUnionArray('kind', stopMapPathSchemas, 'bus.stopMap.paths').catch([]),
}) satisfies z.ZodType<StopMap>;

const httpsUrlSchema = z.string().startsWith('https://').optional().catch(undefined);

const boardingStopSchema = z
  .object({
    id: text,
    name: text,
    detail: optionalText,
    coords: latLngSchema.optional().catch(undefined),
    photoUrl: httpsUrlSchema,
    streetViewUrl: httpsUrlSchema,
    map: stopMapSchema.optional().catch(undefined),
    subwayStation: z.object({ id: text, title: text }).optional().catch(undefined),
  })
  .transform(
    ({ detail, coords, photoUrl, streetViewUrl, map, subwayStation, ...stop }): BoardingStop => {
      const withoutPlace = {
        ...stop,
        ...(detail && { detail }),
        ...(photoUrl && { photoUrl }),
        ...(streetViewUrl && { streetViewUrl }),
        ...(subwayStation && { subwayStation }),
      };
      return coords ? { ...withoutPlace, coords, ...(map && { map }) } : withoutPlace;
    },
  );

const sequenceStopSchema = z
  .object({
    label: text,
    action: parsedBy((action) => (action === 'board' || action === 'alight' ? action : null)),
    timing: openEnum(['scheduled', 'estimated'], 'estimated'),
    stopId: optionalText,
    detail: optionalText,
    note: optionalText,
  })
  .transform(
    ({ stopId, detail, note, ...stop }) =>
      ({ ...stop, ...(stopId && { stopId }), ...(detail && { detail }), ...(note && { note }) }) satisfies SequenceStop,
  );

const wholeSequenceOrDropped = wholeList(sequenceStopSchema, 'bus.stopSequences').optional().catch(undefined);

const stopSequencesSchema = z
  .record(z.string(), wholeSequenceOrDropped)
  .transform((sequences) => {
    const read = Object.entries(sequences).flatMap(([routeType, stops]) => (stops ? [[routeType, stops] as const] : []));
    return read.length > 0 ? Object.fromEntries(read) : undefined;
  })
  .catch(undefined);

const REFRESH_TARGETS: readonly RefreshTarget[] = ['traffic', 'crowding'];

const ESTIMATES_MAX_AGE_SEC = 60;

const MIN_REFRESH_INTERVAL_SEC = 15;

const serviceRefreshSchema = z
  .object({
    targets: z
      .custom<unknown[]>(Array.isArray)
      .catch([])
      .transform((served) => REFRESH_TARGETS.filter((target) => served.includes(target))),
    intervalSec: z
      .number()
      .positive()
      .transform((sec) => Math.max(sec, MIN_REFRESH_INTERVAL_SEC))
      .catch(ESTIMATES_MAX_AGE_SEC),
  })
  .refine(({ targets }) => targets.length > 0)
  .optional()
  .catch(undefined) satisfies z.ZodType<ServiceRefresh | undefined>;

const busServiceSchema = z
  .object({
    serviceId: z.string(),
    label: z.string(),
    endpoint: z.string(),
    stopSequences: stopSequencesSchema,
    refresh: serviceRefreshSchema,
  })
  .transform(
    ({ stopSequences, refresh, ...service }) =>
      ({ ...service, ...(stopSequences && { stopSequences }), ...(refresh && { refresh }) }) satisfies BusService,
  );

const routeBadgeSchema = z.object({ id: z.string(), label: z.string(), color: z.string() }) satisfies z.ZodType<RouteBadge>;

function linkedToCatalog(service: BusService, catalog: ReadonlySet<string>): BusService {
  if (!service.stopSequences) return service;
  const linked = Object.entries(service.stopSequences).map(([routeType, stops]) => [
    routeType,
    stops.map(({ stopId, ...stop }) => ({ ...stop, ...(stopId && catalog.has(stopId) && { stopId }) })),
  ]);
  return { ...service, stopSequences: Object.fromEntries(linked) };
}

const scheduleScreenSchema = z
  .object({
    stops: tolerantArray(boardingStopSchema, 'bus.stops').catch([]),
    services: servedList(busServiceSchema, { where: 'bus.services', keepsCache: true }),
    defaultServiceId: optionalStringKeepingEmptySchema,
    serviceSelector: openEnum(['segmented', 'chips'], 'segmented'),
    routeBadges: servedList(routeBadgeSchema, { where: 'bus.routeBadges' }),
    features: featuresSchema,
  })
  .transform(({ stops, services, defaultServiceId, ...screen }) => {
    const catalog = new Set(stops.map((stop) => stop.id));
    const linked = services.map((service) => linkedToCatalog(service, catalog));
    const named = new Set(linked.flatMap((service) => Object.values(service.stopSequences ?? {}).flat()).flatMap((stop) => stop.stopId ?? []));
    return {
      ...screen,
      services: linked,
      ...(defaultServiceId !== undefined && { defaultServiceId }),
      stops: stops.filter((stop) => named.has(stop.id)),
    } satisfies ScheduleScreenConfig;
  });

const isPresentWithoutFields = (raw: unknown) => raw != null && (typeof raw !== 'object' || Array.isArray(raw));

function screenOf<T extends z.ZodType>(screen: T) {
  return z.preprocess((raw) => (isPresentWithoutFields(raw) ? {} : raw), screen);
}

const groupFields = { id: z.string(), label: z.string(), visibility: visibilitySchema, card: cardSchema };

const scheduleGroupSchema = z.object({
  ...groupFields,
  screenType: z.literal('schedule'),
  screen: screenOf(scheduleScreenSchema),
});

const realtimeGroupSchema = z.object({
  ...groupFields,
  screenType: z.literal('realtime'),
  screen: screenOf(realtimeScreenSchema),
});

function readAnyScreenTypeButScheduleAsRealtime(raw: unknown): unknown {
  if (raw === null || typeof raw !== 'object') return raw;
  const group: Record<string, unknown> = { ...raw };
  return group.screenType === 'schedule' ? raw : { ...group, screenType: 'realtime' };
}

export const busGroupSchema = z.preprocess(
  readAnyScreenTypeButScheduleAsRealtime,
  z.union([scheduleGroupSchema, realtimeGroupSchema]),
) satisfies z.ZodType<BusGroup>;
