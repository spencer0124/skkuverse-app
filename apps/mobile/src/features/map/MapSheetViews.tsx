import { BuildingDetailSheet } from './building/BuildingDetailSheet';
import { BuildingSheetBody, BuildingSheetTracking } from './building/BuildingSheetBody';
import { EventListSheet, EventListSheetTracked, EventListTracking } from './eventmap/EventListSheet';
import { EventMapPeekSheet } from './eventmap/EventMapPeekSheet';
import { PlaceSheetBody } from './eventmap/PlaceSheetBody';
import { toMapSheetKey } from './map-task.rules';
import type { MapSheetViewTable } from './sheet-views.types';

const EVENT_LIST = { presentation: 'swap', profile: 'list', label: 'map.sheet.a11y.list', keyOf: toMapSheetKey } as const;

export const MapSheetViews = {
  skku_building: {
    presentation: 'swap',
    View: BuildingSheetBody,
    profile: 'place',
    label: 'map.sheet.a11y.building',
    keyOf: toMapSheetKey,
    Tracking: BuildingSheetTracking,
  },
  event: {
    presentation: 'swap',
    View: PlaceSheetBody,
    profile: 'peek',
    label: 'map.sheet.a11y.place',
    openingOf: (request) => (request.area ? 'max' : 'min'),
    keyOf: toMapSheetKey,
    Tracking: 'self',
  },
  chip: { ...EVENT_LIST, View: EventListSheet, Tracking: EventListTracking },
} satisfies Partial<MapSheetViewTable>;

export const MapSheetCards = {
  skku_building: { presentation: 'over', View: BuildingDetailSheet, keyOf: toMapSheetKey, Tracking: BuildingSheetTracking },
  event: { presentation: 'over', View: EventMapPeekSheet, keyOf: toMapSheetKey, Tracking: 'self' },
  chip: { ...EVENT_LIST, View: EventListSheetTracked, Tracking: 'self' },
} satisfies Partial<MapSheetViewTable>;
