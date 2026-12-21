
import { router } from 'expo-router';
import type { MapPlaceRef } from '@skkuverse/shared';
import { openMapAtPlace } from '@/features/map/map.service';
import type { PageOrigin } from '@/features/map/sheet-stack.types';
import { markTabSwitch } from '@/platform/analytics';
import { withEntrySource, type EntrySource } from '@/platform/analytics.rules';
import { transitSheetQueue, type PendingTransitSheet } from './transit.store';

export { transitSheetQueue as pendingTransitSheet } from './transit.store';

function openTransitSheet(request: PendingTransitSheet): void {
  transitSheetQueue.set(request);
  markTabSwitch('transit', 'sheet');
  router.dismissTo('/(tabs)/transit' as never);
}

export function openTransitLine(groupId: string, source: EntrySource = 'other'): void {
  openTransitSheet({ kind: 'line', groupId, source });
}

export function openTransitStation(stationId: string, line?: string, source: EntrySource = 'other'): void {
  openTransitSheet({ kind: 'subway_station', stationId, ...(line && { line }), source });
}

function isStationAskedByPage(ref: MapPlaceRef, origin: PageOrigin | undefined): boolean {
  return origin !== undefined && ref.kind === 'subway_station';
}

export function openPlaceAsScreen(ref: MapPlaceRef, source?: EntrySource, origin?: PageOrigin): void {
  if (!isStationAskedByPage(ref, origin)) {
    openMapAtPlace(ref, source);
    return;
  }
  const path = `/subway?station=${encodeURIComponent(ref.placeId)}`;
  router.push((source ? withEntrySource(path, source) : path) as never);
}
