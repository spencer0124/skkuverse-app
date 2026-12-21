import { kstMinutesOfDay } from '@skkuverse/shared';
import { stationArrival, type ArrivalLine } from '../arrival.rules';
import type { RealtimeStation, StopArrivals, TimetableOperation, TimetableRun } from '../transit.types';

export type StopSheetRow =
  | {
      kind: 'live';
      key: string;
      label: string;
      direction: string | null;
      towards: string | null;
      isAlightOnly: boolean;
      arrival: ArrivalLine | undefined;
    }
  | {
      kind: 'timetable';
      key: string;
      label: string;
      isAlightOnly: boolean;
      operation: TimetableOperation;
      next: TimetableRun | null;
    };

export function toStopSheetRows(page: StopArrivals, nowMs: number): StopSheetRow[] {
  return page.routes.map((route): StopSheetRow => {
    const isAlightOnly = route.action === 'alight';
    if (route.kind === 'live') {
      return {
        kind: 'live',
        key: route.groupId,
        label: route.label,
        direction: route.direction?.label ?? null,
        towards: route.towards,
        isAlightOnly,
        arrival: stationArrival(route, nowMs),
      };
    }
    return {
      kind: 'timetable',
      key: `${route.groupId}:${route.serviceId}:${route.routeType}`,
      label: route.label,
      isAlightOnly,
      operation: route.operation,
      next: route.runs[0] ?? null,
    };
  });
}

export function toLineNeighbours(
  stations: readonly RealtimeStation[],
  stationIndex: number,
): { prev: RealtimeStation | null; next: RealtimeStation | null } {
  const paged = stations.filter((s) => s.stopId);
  const before = paged.filter((s) => s.index < stationIndex);
  return {
    prev: before[before.length - 1] ?? null,
    next: paged.find((s) => s.index > stationIndex) ?? null,
  };
}

export function lineEntryOf(page: StopArrivals, groupId: string): { towards: string | null } | null {
  const entry = page.routes.find((r) => r.kind === 'live' && r.groupId === groupId);
  return entry?.kind === 'live' ? { towards: entry.towards } : null;
}

export function kstClockOf(ms: number): string {
  const minutes = kstMinutesOfDay(ms);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
