import type { SharedValue } from 'react-native-reanimated';
import type { ChipSource } from '@/platform/analytics.types';
import type { LatLng } from '@skkuverse/shared';
import type { CameraRequestKind } from './camera-request.rules';
import type { LayerVisibilityInputs, TabScope } from './layers.rules';
import type { MapChip, MapChipCamera, MapConfig, MapTabId } from './map-config.types';
import type { FedPlaceKind, MapOverlay, MapPlace } from './overlay.types';
import type { DetentMeasure, RootSheet } from './sheet-detents.rules';
import type { MapOverlayLens } from './sheet-stack.types';
import type { MapSheetViewTable } from './sheet-views.types';

export interface MapHostEventPlaces {
  endpoint: string | null;
  overlays: readonly MapOverlay[];
  byId: ReadonlyMap<string, MapOverlay>;
  settled: boolean;
}

export type MapRootSheets = Readonly<Partial<Record<MapTabId, RootSheet>>>;

export type FedPlaces = Readonly<Partial<Record<FedPlaceKind, ReadonlyMap<string, MapPlace>>>>;

export interface MapSheetActions {
  lowerToReveal: () => void;
}

export interface MapWorld {
  mapConfig: MapConfig | null;
  tabScope: TabScope;
  layerState: LayerVisibilityInputs;
  now: number;
  eventPlaces: MapHostEventPlaces;
  fedPlaces: FedPlaces;
}

export interface MapCommands {
  moveTo: (target: MapChipCamera, options: { request: CameraRequestKind | null }) => void;
  fitBounds: (points: readonly (LatLng | null)[], options: { request: CameraRequestKind | null }) => void;
  runChip: (chip: MapChip, source: ChipSource) => void;
  lowerToReveal: (tab: MapTabId) => void;
}

export interface MapLayout {
  containerHeight: number;
  controlsBottom: number;
  floatInset: number;
  visibleMapReady: boolean;
  modalCardBottomGap: number | null;
  sheetContentBottom: number;
  detentMeasure: Readonly<Record<MapTabId, DetentMeasure>>;
  sheetTop: Readonly<Record<MapTabId, SharedValue<number>>>;
  sheetAnchor: Readonly<Record<MapTabId, SharedValue<number>>>;
  coveredTabs: Readonly<Partial<Record<MapTabId, boolean>>>;
}

export interface MapRegistry {
  views: Partial<MapSheetViewTable>;
  rootSheets: MapRootSheets;
  publishCoversTabBar: (tab: MapTabId, covers: boolean) => void;
  registerSheetActions: (tab: MapTabId, actions: MapSheetActions | null) => void;
  publishLens: (tab: MapTabId, entryId: number, lens: MapOverlayLens | null) => void;
  publishPlaces: (kind: FedPlaceKind, places: readonly MapPlace[] | null) => void;
}
