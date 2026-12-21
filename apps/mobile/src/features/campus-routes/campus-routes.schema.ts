import { z } from 'zod';
import {
  finiteNumber,
  openEnum,
  openUnionArray,
  opt,
  parseActionType,
  parsedBy,
  text,
  toEpochMs,
  tolerantArray,
} from '@skkuverse/shared';
import type {
  BoardCall,
  CampusRoute,
  UpcomingCall,
  PlaceAction,
  RouteLeg,
  RoutePlace,
  RouteWarning,
} from './campus-routes.types';

const instant = parsedBy((v) => (typeof v === 'string' ? toEpochMs(v) : null));

const optionalInstant = instant.nullish().catch(undefined).transform((v) => v ?? undefined);

const actionSchema = z
  .object({ actionType: z.unknown().transform(parseActionType), actionValue: text })
  .transform((a): PlaceAction | undefined => (a.actionType === 'unknown' ? undefined : a));

const placeSchema = z
  .object({ name: text, action: opt(actionSchema).catch(undefined) })
  .transform(({ name, action }): RoutePlace => (action ? { name, action } : { name }));

const callSchema = z
  .object({
    runId: opt(text).catch(undefined),
    vehicleId: opt(text).catch(undefined),
    isLastRun: z.boolean().catch(false),
  })
  .transform(({ runId, vehicleId, isLastRun }): BoardCall => ({ isHeadwayGuess: !runId && !vehicleId, isLastRun }));

const UNKNOWN_CALL: BoardCall = { isHeadwayGuess: true, isLastRun: false };

const callTimesSchema = z.object({
  expectedDepartureAt: optionalInstant,
  scheduledDepartureAt: optionalInstant,
  expectedArrivalAt: optionalInstant,
  scheduledArrivalAt: optionalInstant,
});

function toBoardTime(call: z.infer<typeof callTimesSchema>): number | undefined {
  const listed = call.expectedDepartureAt ?? call.scheduledDepartureAt ?? call.expectedArrivalAt ?? call.scheduledArrivalAt;
  if (listed === undefined) return undefined;
  return call.expectedArrivalAt !== undefined && call.expectedArrivalAt > listed ? call.expectedArrivalAt : listed;
}

const upcomingCallSchema = callTimesSchema.and(callSchema).transform((call, ctx): UpcomingCall => {
  const at = toBoardTime(call);
  if (at === undefined) {
    ctx.addIssue({ code: 'custom', message: 'a call with no time' });
    return z.NEVER;
  }
  return { at, isHeadwayGuess: call.isHeadwayGuess, isLastRun: call.isLastRun };
});

const legBase = {
  from: placeSchema,
  to: placeSchema,
  startAt: instant,
  endAt: instant,
  durationSec: finiteNumber,
  label: text,
  icon: z.string().catch(''),
  color: opt(z.string().regex(/^[0-9a-fA-F]{6}$/)).catch(undefined),
};

const KNOWN_LEG_KINDS = ['ride', 'walk', 'transfer'];

const stopSchema = z.object({ place: placeSchema });

const stopsSchema = parsedBy((raw): RoutePlace[] | null => {
  if (!Array.isArray(raw)) return null;
  const places = raw.flatMap((stop) => {
    const result = stopSchema.safeParse(stop);
    return result.success ? [result.data.place] : [];
  });
  return places.length === raw.length ? places : null;
})
  .nullable()
  .catch(null);

const legSchema = z.union([
  z
    .object({
      kind: z.literal('ride'),
      ...legBase,
      mode: z.unknown(),
      board: callSchema.catch(UNKNOWN_CALL),
      upcoming: tolerantArray(upcomingCallSchema, 'campusRoutes.upcoming').catch([]),
      stops: stopsSchema,
    })
    .transform(({ mode, ...leg }) => ({ ...leg, isRail: mode === 'subway' })),
  z.object({ kind: z.literal(['walk', 'transfer']), ...legBase }),
  z
    .object({ kind: text.refine((kind) => !KNOWN_LEG_KINDS.includes(kind)), ...legBase })
    .transform((leg) => ({ ...leg, kind: 'other' as const })),
]);

const legsSchema = parsedBy((raw): [RouteLeg, ...RouteLeg[]] | null => {
  if (!Array.isArray(raw)) return null;
  const [first, ...rest] = raw.flatMap((leg) => {
    const result = legSchema.safeParse(leg);
    return result.success ? [result.data] : [];
  });
  return first && rest.length + 1 === raw.length ? [first, ...rest] : null;
});

const warningSchema = z.object({ code: text, message: text }).transform((w) => w satisfies RouteWarning);

const optionBase = {
  id: text,
  name: text,
  warnings: tolerantArray(warningSchema, 'campusRoutes.warnings').catch([]),
};

const runningSchema = z.object({
  status: z.literal('running'),
  ...optionBase,
  leaveAt: instant,
  arriveAt: instant,
  legs: legsSchema,
});

const notRunningSchema = z.object({
  status: z.literal('notRunning'),
  ...optionBase,
  reason: openEnum(['ended', 'notStarted', 'unavailable'] as const, 'ended'),
  nextServiceAt: optionalInstant,
});

const routeSchema = z.object({
  id: text,
  name: text,
  options: openUnionArray('status', { running: runningSchema, notRunning: notRunningSchema }, 'campusRoutes.options'),
});

export const campusRoutesSchema = z.object({
  routes: tolerantArray(routeSchema, 'campusRoutes.routes'),
}) satisfies z.ZodType<{ routes: CampusRoute[] }>;

export const campusRoutesMetaSchema = z
  .object({ serverNow: optionalInstant })
  .catch({ serverNow: undefined })
  .transform(({ serverNow }) => (serverNow === undefined ? {} : { serverNowMs: serverNow }));

