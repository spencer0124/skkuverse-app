import type { MapDetent } from '@/features/map/sheet-detents.constants';
import type {
  BusStop,
  BusStopRoute,
  LineStation,
  LiveVehicle,
  RealtimeScreenConfig,
  RealtimeStation,
  VehiclePosition,
} from '../transit.types';

function entryAtOrFirst(entries: readonly BusStopRoute[], stationIndex: number): BusStopRoute | undefined {
  return entries.find((r) => r.kind === 'live' && r.stationIndex === stationIndex) ?? entries[0];
}

export function toLineStations(
  groupId: string,
  stations: readonly RealtimeStation[],
  stops: readonly BusStop[],
): LineStation[] {
  const byId = new Map(stops.map((stop) => [stop.id, stop]));
  return stations.map((station) => {
    const stop = station.stopId ? byId.get(station.stopId) : undefined;
    const entries = stop?.routes.filter((r) => r.kind === 'live' && r.groupId === groupId) ?? [];
    const entry = entryAtOrFirst(entries, station.index);
    return {
      station,
      stopId: station.stopId ?? null,
      name: stop?.name ?? null,
      coords: stop?.coords ?? null,
      campus: stop?.campus ?? null,
      towards: entry?.kind === 'live' ? entry.towards : null,
    };
  });
}

export interface LineSection {
  id: string;
  label: string;
  firstRow: number;
}

const byFirstRow = (a: LineSection, b: LineSection) => a.firstRow - b.firstRow;

export function toLineSections(screen: Pick<RealtimeScreenConfig, 'directions' | 'stations'>): LineSection[] {
  const sections: LineSection[] = [];
  for (const { id, label, fromIndex, toIndex } of screen.directions) {
    const firstRow = screen.stations.findIndex((s) => s.index >= fromIndex && s.index <= toIndex);
    if (firstRow >= 0) sections.push({ id, label, firstRow });
  }
  return sections.sort(byFirstRow);
}

export type PlacedVehicle = LiveVehicle & { position: VehiclePosition };

export function isPlaced(vehicle: LiveVehicle): vehicle is PlacedVehicle {
  return vehicle.position !== null;
}

export function isUserExpandedToPage(detent: MapDetent, screenReader: boolean): boolean {
  return detent === 'page' && !screenReader;
}

export interface FramedAt {
  entry: number;
  detent: MapDetent;
}

export function restoreOwnsFraming(entryFramed: boolean, lastFramed: FramedAt | null): boolean {
  return lastFramed === null && entryFramed;
}
