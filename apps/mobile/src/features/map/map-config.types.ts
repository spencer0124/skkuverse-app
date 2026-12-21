import type { ActionType, Campus } from '@skkuverse/shared';


export interface NaverConfig {
  styleId?: string;
}


export interface CampusDef {
  id: Campus;
  label: string;
  centerLat: number;
  centerLng: number;
  defaultZoom: number;
  defaultTilt: number;
  defaultBearing: number;
  radiusM?: number;
}


export interface MapLayerStyle {
  color?: string;
  outlineColor?: string;
  /** `NaverMapPolygonOverlay` defaults it to zero, so an unstyled zone has no border. */
  outlineWidth?: number;
  fillOpacity?: number;
  minZoom?: number;
  maxZoom?: number;
  width?: number;
  height?: number;
  size?: number;
  captionTextSize?: number;
  zIndex?: number;
  shape?: MarkerShape;
}

export type MarkerShape = 'pin' | 'dot' | 'dotThenPin';

export interface DailyWindow {
  startMinutes: number;
  endMinutes: number;
}

export type LayerLens = Readonly<Record<string, boolean>>;

export type LayerDefaultVisibility =
  | { kind: 'always' }
  | { kind: 'never' }
  | { kind: 'scheduled'; windows: DailyWindow[] };

export interface MapLayerDef {
  id: string;
  label: string;
  defaultVisibleWhen: LayerDefaultVisibility | null;
  endpoint: string;
  markerStyle?: 'numberCircle' | 'numberDot' | 'textLabel' | 'placeDot';
  style?: MapLayerStyle;
  userConfigurable: boolean;
  chipGroupId: string | null;
  tabs?: readonly MapTabId[];
}


export interface MapCameraMotion {
  zoom: number;
  tilt: number;
  bearing: number;
  durationMs: number;
}

export interface MapChipCamera extends MapCameraMotion {
  lat: number;
  lng: number;
}

export type MapChipIcon = { kind: 'emoji'; emoji: string };

export type MapChipAction =
  | { kind: 'webview'; url: string }
  | { kind: 'link'; actionType: ActionType; actionValue: string }
  | {
      kind: 'focus';
      camera: MapChipCamera;
      layerIds: string[];
    }
  | {
      kind: 'layers';
      layerIds: string[];
      camera: MapChipCamera | null;
    };

export interface MapChip {
  id: string;
  label: string;
  icon: MapChipIcon | null;
  action: MapChipAction;
  isReset: boolean;
  list: MapChipList | null;
  tabs?: readonly MapTabId[];
  opensIn?: MapTabId;
}

export interface MapChipFacetOption {
  id: string;
  label: string;
  window: TimeWindow | null;
}

export type MapChipFacetSelect = 'required' | 'optional';

export interface MapChipFacet {
  id: string;
  label: string;
  select: MapChipFacetSelect;
  options: MapChipFacetOption[];
}

export type MapListSort =
  | { key: 'order'; scopeFacetId: string | null }
  | { key: 'title'; scopeFacetId: null };

export interface MapChipList {
  facets: MapChipFacet[];
  sort: MapListSort;
}

export interface MapCameraDefaults {
  markerFocus: MapCameraMotion;
  campusFocus: { durationMs: number };
}


export interface MapConfig {
  naver: NaverConfig;
  campuses: CampusDef[];
  layers: MapLayerDef[];
  chips: MapChip[];
  cameraDefaults: MapCameraDefaults;
}


export type MapTabId = 'map' | 'transit';

export interface TimeWindow {
  startAt: string;
  endAt: string;
}
