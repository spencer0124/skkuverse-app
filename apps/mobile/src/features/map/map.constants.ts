import type { CampusDef, MapCameraDefaults, MapConfig, MapTabId } from './map-config.types';

export const DEFAULT_NAVER_STYLE_ID = '91a6fcf5-9d03-4762-99a5-7e58a5674628';

const NSC_GRID_BEARING_DEG = 6;

export const DEFAULT_CAMERA_DEFAULTS: MapCameraDefaults = {
  markerFocus: { zoom: 17.5, tilt: 0, bearing: 0, durationMs: 500 },
  campusFocus: { durationMs: 500 },
};

export const FALLBACK_CAMPUS: CampusDef = {
  id: 'hssc',
  label: '인사캠',
  centerLat: 37.587241,
  centerLng: 126.992858,
  defaultZoom: 15.8,
  defaultTilt: 0,
  defaultBearing: 0,
};

export const DEFAULT_TABS: readonly MapTabId[] = ['map'];

export const DEFAULT_MAP_CONFIG: MapConfig = {
  naver: { styleId: DEFAULT_NAVER_STYLE_ID },
  campuses: [
    FALLBACK_CAMPUS,
    {
      id: 'nsc',
      label: '자과캠',
      centerLat: 37.29358,
      centerLng: 126.974942,
      defaultZoom: 15.8,
      defaultTilt: 0,
      defaultBearing: NSC_GRID_BEARING_DEG,
    },
  ],
  layers: [
    {
      id: 'building_numbers',
      label: '건물번호',
      defaultVisibleWhen: { kind: 'always' },
      endpoint: '/map/overlays/campus',
      markerStyle: 'numberCircle',
      userConfigurable: true,
      chipGroupId: null,
      tabs: DEFAULT_TABS,
    },
    {
      id: 'building_labels',
      label: '건물이름',
      defaultVisibleWhen: { kind: 'always' },
      endpoint: '/map/overlays/campus',
      markerStyle: 'textLabel',
      userConfigurable: true,
      chipGroupId: null,
      tabs: DEFAULT_TABS,
    },
  ],
  chips: [],
  cameraDefaults: DEFAULT_CAMERA_DEFAULTS,
};

export const FOCUSED_PLACE_LAYER = 'transit_focus';

export const DEFAULT_CAMPUS_RADIUS_M = 1000;
