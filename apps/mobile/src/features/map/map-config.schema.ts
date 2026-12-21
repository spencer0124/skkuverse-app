import { z } from 'zod';
import {
  CAMPUSES,
  openEnum,
  opt,
  optionalText,
  parseActionType,
  parseMiniAppTarget,
  text,
  toMinutesOfDay,
  tolerantArray,
} from '@skkuverse/shared';
import { DEFAULT_CAMERA_DEFAULTS, DEFAULT_NAVER_STYLE_ID, FALLBACK_CAMPUS } from './map.constants';
import { fieldBearingData, listOf, maybeNumber, maybeString, numberOr, required, requiredNumber, timestamp } from './map.schema';
import type {
  CampusDef,
  DailyWindow,
  LayerDefaultVisibility,
  MapCameraDefaults,
  MapCameraMotion,
  MapChip,
  MapChipAction,
  MapChipFacet,
  MapChipFacetOption,
  MapChipIcon,
  MapChipList,
  MapConfig,
  MapLayerDef,
  MapLayerStyle,
  MapTabId,
  NaverConfig,
  TimeWindow,
} from './map-config.types';

const MARKER_STYLES = ['numberCircle', 'numberDot', 'textLabel', 'placeDot'] as const;
const MARKER_SHAPES = ['pin', 'dot', 'dotThenPin'] as const;
const MAP_TAB_IDS = ['map', 'transit'] as const satisfies readonly MapTabId[];
const FACET_SELECTS = ['required', 'optional'] as const;

const tabsSchema = tolerantArray(openEnum(MAP_TAB_IDS), 'map.tabs')
  .transform((tabs) => tabs.filter((tab): tab is MapTabId => tab !== undefined))
  .optional()
  .catch(undefined);

const withTabs = (tabs: MapTabId[] | undefined) => (tabs ? { tabs } : {});

const naverSchema = z
  .object({ styleId: z.string().trim().min(1).catch(DEFAULT_NAVER_STYLE_ID) })
  .catch(() => ({ styleId: DEFAULT_NAVER_STYLE_ID })) satisfies z.ZodType<NaverConfig>;

const campusSchema = z.object({
  id: required(openEnum(CAMPUSES)),
  label: z.string(),
  centerLat: requiredNumber,
  centerLng: requiredNumber,
  defaultZoom: numberOr(FALLBACK_CAMPUS.defaultZoom),
  defaultTilt: numberOr(0),
  defaultBearing: numberOr(0),
  radiusM: maybeNumber,
}) satisfies z.ZodType<CampusDef>;

const cameraMotion = (fallback: MapCameraMotion) =>
  z
    .object({
      zoom: numberOr(fallback.zoom),
      tilt: numberOr(fallback.tilt),
      bearing: numberOr(fallback.bearing),
      durationMs: numberOr(fallback.durationMs),
    })
    .catch(() => ({ ...fallback })) satisfies z.ZodType<MapCameraMotion>;

const { campusFocus: CAMPUS_FOCUS, markerFocus: MARKER_FOCUS } = DEFAULT_CAMERA_DEFAULTS;
const cameraDefaultsSchema = z
  .object({
    markerFocus: cameraMotion(MARKER_FOCUS),
    campusFocus: z
      .object({ durationMs: numberOr(CAMPUS_FOCUS.durationMs) })
      .catch(() => ({ durationMs: CAMPUS_FOCUS.durationMs })),
  })
  .catch(() => ({ markerFocus: { ...MARKER_FOCUS }, campusFocus: { durationMs: CAMPUS_FOCUS.durationMs } })) satisfies z.ZodType<MapCameraDefaults>;

const layerStyleSchema = z.object({
  color: maybeString,
  outlineColor: maybeString,
  outlineWidth: maybeNumber,
  fillOpacity: maybeNumber,
  minZoom: maybeNumber,
  maxZoom: maybeNumber,
  width: maybeNumber,
  height: maybeNumber,
  size: maybeNumber,
  captionTextSize: maybeNumber,
  zIndex: maybeNumber,
  shape: openEnum(MARKER_SHAPES),
}) satisfies z.ZodType<MapLayerStyle>;

const dailyWindowSchema = z
  .object({ start: z.string(), end: z.string() })
  .transform(({ start, end }, ctx): DailyWindow => {
    const startMinutes = toMinutesOfDay(start);
    const endMinutes = toMinutesOfDay(end);
    if (startMinutes === null || endMinutes === null || startMinutes === endMinutes) {
      ctx.addIssue({ code: 'custom', message: 'map.layers.windows has an unreadable or empty window' });
      return z.NEVER;
    }
    return { startMinutes, endMinutes };
  });

const defaultVisibleWhenSchema = z
  .union([
    z.object({ kind: z.literal('always') }),
    z.object({ kind: z.literal('never') }),
    z.object({
      kind: z.literal('scheduled'),
      windows: tolerantArray(dailyWindowSchema, 'map.layers.windows').refine((windows) => windows.length > 0),
    }),
  ])
  .nullable()
  .catch(null) satisfies z.ZodType<LayerDefaultVisibility | null>;

const layerSchema = z
  .object({
    id: z.string(),
    label: z.string(),
    defaultVisibleWhen: defaultVisibleWhenSchema,
    endpoint: z.string(),
    markerStyle: openEnum(MARKER_STYLES),
    userConfigurable: z
      .unknown()
      .optional()
      .transform((value) => value !== false),
    chipGroupId: optionalText.transform((id) => id ?? null),
    style: layerStyleSchema.optional().catch(undefined),
    tabs: tabsSchema,
  })
  .transform(({ tabs, ...layer }): MapLayerDef => ({ ...layer, ...withTabs(tabs) }));

const chipIconSchema = z
  .object({ kind: z.literal('emoji'), emoji: text })
  .nullable()
  .catch(null) satisfies z.ZodType<MapChipIcon | null>;

const chipCameraSchema = z.object({
  lat: requiredNumber.refine((lat) => Math.abs(lat) <= 90),
  lng: requiredNumber.refine((lng) => Math.abs(lng) <= 180),
  zoom: maybeNumber,
  tilt: maybeNumber,
  bearing: maybeNumber,
  durationMs: maybeNumber,
});
type WireChipCamera = z.output<typeof chipCameraSchema>;

const layerIdsSchema = tolerantArray(optionalText, 'map.chips.layerIds').transform((ids) =>
  ids.filter((id): id is string => id !== undefined),
);

const chipActionSchema = z.union([
  z.object({ kind: z.literal('webview'), url: text }),
  z
    .object({
      kind: z.literal('link'),
      actionType: z.unknown().optional().transform(parseActionType),
      actionValue: text,
    })
    .refine(({ actionType }) => actionType !== 'unknown' && actionType !== 'content')
    .refine(({ actionType, actionValue }) => actionType !== 'miniapp' || parseMiniAppTarget(actionValue) !== null),
  z.object({ kind: z.literal('focus'), camera: chipCameraSchema, layerIds: layerIdsSchema }),
  z.object({
    kind: z.literal('layers'),
    layerIds: layerIdsSchema,
    camera: chipCameraSchema.nullish().transform((camera) => camera ?? null),
  }),
]);

const timeWindowSchema = z.object({ startAt: timestamp, endAt: timestamp }) satisfies z.ZodType<TimeWindow>;

const facetOptionSchema = z.object({
  id: text,
  label: text,
  window: timeWindowSchema.nullable().catch(null),
}) satisfies z.ZodType<MapChipFacetOption>;

const facetSchema = z.object({
  id: text,
  label: text,
  select: required(openEnum(FACET_SELECTS)),
  options: tolerantArray(facetOptionSchema, 'map.chips.options').refine((options) => options.length > 0),
}) satisfies z.ZodType<MapChipFacet>;

const chipListSchema = z
  .object({
    facets: tolerantArray(facetSchema, 'map.chips.facets').catch(() => []),
    sort: z
      .object({ key: z.unknown().optional(), scopeFacetId: z.unknown().optional() })
      .catch(() => ({ key: undefined, scopeFacetId: undefined })),
  })
  .transform(({ facets, sort }): MapChipList => {
    if (sort.key === 'title') return { facets, sort: { key: 'title', scopeFacetId: null } };
    const scope = sort.scopeFacetId;
    const scopeFacetId = typeof scope === 'string' && facets.some((f) => f.id === scope) ? scope : null;
    return { facets, sort: { key: 'order', scopeFacetId } };
  })
  .nullable()
  .catch(null);

const chipSchema = z
  .object({
    id: text,
    label: text,
    icon: chipIconSchema,
    action: chipActionSchema,
    isReset: z
      .unknown()
      .optional()
      .transform((value) => value === true),
    list: chipListSchema,
    tabs: tabsSchema,
    opensIn: opt(required(openEnum(MAP_TAB_IDS))),
  })
  .transform(({ tabs, opensIn, ...chip }) => ({ ...chip, ...withTabs(tabs), ...(opensIn ? { opensIn } : {}) }));
type WireChip = z.output<typeof chipSchema>;

function withMotion(camera: WireChipCamera, focus: MapCameraMotion) {
  return {
    lat: camera.lat,
    lng: camera.lng,
    zoom: camera.zoom ?? focus.zoom,
    tilt: camera.tilt ?? focus.tilt,
    bearing: camera.bearing ?? focus.bearing,
    durationMs: camera.durationMs ?? focus.durationMs,
  };
}

function withMarkerFocus(chip: WireChip, focus: MapCameraMotion): MapChip {
  const { action } = chip;
  const resolved: MapChipAction =
    action.kind === 'focus'
      ? { ...action, camera: withMotion(action.camera, focus) }
      : action.kind === 'layers'
        ? { ...action, camera: action.camera && withMotion(action.camera, focus) }
        : action;
  return { ...chip, action: resolved };
}

const configFieldsSchema = z.object({
  naver: naverSchema,
  cameraDefaults: cameraDefaultsSchema,
  layers: listOf(layerSchema, 'map.layers'),
  campuses: listOf(campusSchema, 'map.campuses'),
  chips: listOf(chipSchema, 'map.chips'),
});

export const mapConfigSchema = fieldBearingData.transform((data, ctx): MapConfig => {
  const fields = configFieldsSchema.safeParse(data);
  if (!fields.success) {
    ctx.addIssue({ code: 'custom', message: 'map.layers, map.campuses or map.chips is not a list' });
    return z.NEVER;
  }
  const { naver, cameraDefaults, layers, campuses, chips } = fields.data;

  const servedLayers = Array.isArray(data.layers) && data.layers.length > 0;
  if (servedLayers && layers.every((layer) => layer.defaultVisibleWhen === null)) {
    ctx.addIssue({ code: 'custom', message: 'map.layers has no readable layer' });
    return z.NEVER;
  }

  return {
    naver,
    campuses,
    layers,
    chips: chips.map((chip) => withMarkerFocus(chip, cameraDefaults.markerFocus)),
    cameraDefaults,
  };
});
