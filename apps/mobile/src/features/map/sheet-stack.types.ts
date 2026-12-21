import type { TransitSheetRequest } from '@/features/transit/transit.types';
import type { EntrySource } from '@/platform/analytics.rules';
import type { CampusSuggestion, DismissedSuggestionKey } from './campus-proximity.types';
import type { LayerLens } from './map-config.types';
import type { MapOverlay } from './overlay.types';
import type { MapDetent } from './sheet-detents.constants';
import type { TaskOverlayRole } from './sheet-stack.constants';

export type PlaceSource = Extract<
  EntrySource,
  'pin' | 'zone' | 'path' | 'list' | 'deeplink' | 'miniapp' | 'webview' | 'sdui' | 'place_sheet' | 'other'
>;

export type MapPlaceSheetRequest =
  | {
      kind: 'skku_building';
      placeId: string;
      highlightSpaceCd: string | null;
      highlightFloor?: string | null;
      source: EntrySource;
    }
  | { kind: 'event'; placeId: string; source: PlaceSource; area?: boolean }
  | { kind: 'chip'; chipId: string };

export type MapSheetRequest = MapPlaceSheetRequest | TransitSheetRequest;
export type MapSheetKind = MapSheetRequest['kind'];
export type MapSheetRequestOf<K extends MapSheetKind> = Extract<MapSheetRequest, { kind: K }>;

export interface MapCameraSnapshot {
  latitude: number;
  longitude: number;
  zoom: number;
  tilt: number;
  bearing: number;
}

export interface MapSheetEntry {
  id: number;
  request: MapSheetRequest;
  key: string;
  layers: LayerLens;
  detent: MapDetent;
  camera: MapCameraSnapshot | null;
  framed: boolean;
  origin?: PageOrigin;
}

export interface PageOrigin {
  href: string;
  params: Readonly<Record<string, string>>;
}

export interface MapTaskState {
  stack: readonly MapSheetEntry[];
  nextId: number;
  suggestion: CampusSuggestion | null;
  dismissedSuggestion: DismissedSuggestionKey | null;
}

export type MapSheetEntryOf<K extends MapSheetKind> = MapSheetEntry & { request: MapSheetRequestOf<K> };


export type TaskOverlay = MapOverlay & {
  role: TaskOverlayRole;
  color?: string;
};

export interface TaskHeader {
  title: string;
}

export interface MapOverlayLens {
  overlays?: readonly TaskOverlay[];
  dimOthers?: boolean;
  hiddenIds?: ReadonlySet<string>;
  header?: TaskHeader;
}
