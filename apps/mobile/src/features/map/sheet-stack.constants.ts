import type { ExpandableDetents, SheetDetent } from '@skkuverse/sds';
import { LEVEL_SURFACE, type MapDetent } from './sheet-detents.constants';

export type MapSheetProfileName = 'campusRoot' | 'thisWeekRoot' | 'transitRoot' | 'place' | 'peek' | 'list' | 'stop' | 'route';

export type TaskOverlayRole = 'stop' | 'directionLabel' | 'focusedPlace';
export const TASK_OVERLAY_ROLES: readonly TaskOverlayRole[] = ['stop', 'directionLabel', 'focusedPlace'];

export type MapLensName = 'everything' | 'routeOnly' | 'routeWithStops' | 'routeWithStopsAndLabels' | 'focusedStop';
export const MAP_LENS_ROLES: Readonly<Record<MapLensName, ReadonlySet<TaskOverlayRole>>> = {
  everything: new Set(TASK_OVERLAY_ROLES),
  routeOnly: new Set(),
  routeWithStops: new Set(['stop']),
  routeWithStopsAndLabels: new Set(['stop', 'directionLabel']),
  focusedStop: new Set(TASK_OVERLAY_ROLES),
};

export type TopChromeName = 'world' | 'taskField' | 'none';

export type SheetBodyVariant = 'full' | 'headerOnly';


export type DetentFraming = { kind: 'keep' } | { kind: 'fit'; margin: { top: number; bottom: number } };

export const KEEP: DetentFraming = { kind: 'keep' };

export interface LevelPresentation {
  lens: MapLensName;
  body: SheetBodyVariant;
  framing: DetentFraming;
  surface: 'glass' | 'solid';
}

/** gorhom lets the list scroll only at the top level (`SHEET_STATE.EXTENDED`). */
export interface DetentPresentation extends LevelPresentation {
  chrome: TopChromeName;
  listScrolls: boolean;
}

export const ROOT_PRESENTATION: DetentPresentation = {
  lens: 'everything',
  chrome: 'world',
  body: 'full',
  framing: KEEP,
  surface: 'glass',
  listScrolls: false,
};

export interface MapSheetProfile {
  chrome: 'world' | 'taskField';
  levels: readonly [MapDetent, MapDetent, ...MapDetent[]];
  opening: MapDetent;
  at: Readonly<Record<MapDetent, LevelPresentation>>;
}

export function sdsDetentsOf(levels: MapSheetProfile['levels'], initial: SheetDetent | undefined): ExpandableDetents {
  if (levels.length === 2) return { detents: ['small', 'medium'], initial: initial === 'large' ? undefined : initial };
  return { detents: ['small', 'medium', 'large'], initial };
}

function throughout(presentation: Omit<LevelPresentation, 'surface'>): Readonly<Record<MapDetent, LevelPresentation>> {
  const at = (level: MapDetent): LevelPresentation => ({ ...presentation, surface: LEVEL_SURFACE[level] });
  return { min: at('min'), mid: at('mid'), max: at('max'), page: at('page') };
}

const WORLD = throughout({ lens: 'everything', body: 'full', framing: KEEP });

const DIRECTION_LABEL_ROOM_PT = 48;
const STOP_NAME_ROOM_PT = 24;
const NAVER_FIT_PADDING_PT = 8;
const ROUTE_OUTLINE_PT = 4;
const OUTLINED_ROUTE_ROOM_PT = NAVER_FIT_PADDING_PT + ROUTE_OUTLINE_PT;

export const MAP_SHEET_PROFILES = {
  campusRoot: { chrome: 'world', levels: ['min', 'mid', 'max'], opening: 'min', at: WORLD },
  thisWeekRoot: { chrome: 'world', levels: ['min', 'mid', 'max'], opening: 'mid', at: WORLD },
  transitRoot: { chrome: 'world', levels: ['min', 'mid', 'max'], opening: 'max', at: WORLD },
  place: { chrome: 'world', levels: ['min', 'mid', 'page'], opening: 'mid', at: WORLD },
  peek: { chrome: 'world', levels: ['min', 'mid', 'max'], opening: 'min', at: WORLD },
  list: { chrome: 'world', levels: ['min', 'mid', 'max'], opening: 'mid', at: WORLD },
  stop: {
    chrome: 'taskField',
    levels: ['min', 'mid', 'max'],
    opening: 'mid',
    at: throughout({ lens: 'focusedStop', body: 'full', framing: KEEP }),
  },
  route: {
    chrome: 'taskField',
    levels: ['min', 'mid', 'page'],
    opening: 'mid',
    at: {
      min: {
        lens: 'routeWithStopsAndLabels',
        body: 'headerOnly',
        framing: { kind: 'fit', margin: { top: DIRECTION_LABEL_ROOM_PT, bottom: STOP_NAME_ROOM_PT } },
        surface: LEVEL_SURFACE.min,
      },
      mid: {
        lens: 'routeWithStops',
        body: 'full',
        framing: { kind: 'fit', margin: { top: OUTLINED_ROUTE_ROOM_PT, bottom: OUTLINED_ROUTE_ROOM_PT } },
        surface: LEVEL_SURFACE.mid,
      },
      max: { lens: 'routeWithStops', body: 'full', framing: KEEP, surface: LEVEL_SURFACE.max },
      page: { lens: 'routeOnly', body: 'full', framing: KEEP, surface: LEVEL_SURFACE.page },
    },
  },
} satisfies Readonly<Record<MapSheetProfileName, MapSheetProfile>>;

export type MapRootProfileName = 'campusRoot' | 'thisWeekRoot' | 'transitRoot';
