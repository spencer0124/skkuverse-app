import { floorBadge, getLocalizedText, type AppLanguage } from '@skkuverse/shared';
import { FACILITY_KINDS } from '../building.constants';
import type {
  BuildingConnection,
  BuildingFacility,
  FacilityIconKind,
  FacilityKind,
  FloorInfo,
  FloorSpace,
} from '../building.types';

export const LABEL_SEPARATOR = ' · ';

/** WHY: `toFloor` is the Korean floor name the target building lists, which is what a request to open it on that floor carries. */
export interface ConnectionChip {
  label: string;
  targetSkkuId: number;
  toFloor: string;
}

/** WHY: the chip is an icon alone, so its label is what a screen reader says. */
export interface FacilityChip {
  kind: FacilityIconKind;
  label: string;
}

/** WHY: a row has room for this many bare icons, so a floor with more kinds counts the rest. */
export const FLOOR_ICON_LIMIT = 3;

/** WHY: the screen reader hears every kind in `label`, though the row draws only the first few. */
export interface FacilityIconSummary {
  shown: FacilityChip[];
  extra: number;
  label: string;
}

export type ConnectionSummary =
  | { kind: 'none' }
  | { kind: 'single'; chip: ConnectionChip }
  | { kind: 'many'; count: number };

/** WHY: a line says what a facility is and where, so it never repeats the building or the floor that the row above it already names. */
export interface FacilityLine {
  id: string;
  kind: FacilityKind;
  text: string;
}

export interface FloorRow {
  index: number;
  badge: string;
  label: string;
  facilityChips: FacilityChip[];
  facilityIcons: FacilityIconSummary;
  facilityLines: FacilityLine[];
  connections: ConnectionChip[];
  connectionSummary: ConnectionSummary;
  rooms: FloorSpace[];
}

export function floorIndexOfSpace(floors: FloorInfo[], spaceCd: string | undefined): number | null {
  if (!spaceCd) return null;
  const index = floors.findIndex((f) => f.spaces.some((s) => s.spaceCd === spaceCd));
  return index >= 0 ? index : null;
}

export function floorIndexOfName(floors: FloorInfo[], nameKo: string | undefined): number | null {
  if (!nameKo) return null;
  const index = floors.findIndex((f) => f.floor.ko === nameKo);
  return index >= 0 ? index : null;
}

/** WHY: the server read the departments from Korean room names, so another language shows the floor's name. */
export function floorLabel(floor: FloorInfo, lang: AppLanguage): string {
  const name = getLocalizedText(floor.floor, lang);
  return lang === 'ko' && floor.departments.length > 0 ? floor.departments.join(LABEL_SEPARATOR) : name;
}

const KIND_ORDER = new Map<FacilityKind, number>(FACILITY_KINDS.map((kind, i) => [kind, i]));

/** WHY: `other` has no icon, so it shows in the facilities section alone. */
export function facilityChipsOnFloor(facilities: BuildingFacility[], floorKo: string, lang: AppLanguage): FacilityChip[] {
  const chips = new Map<FacilityIconKind, FacilityChip>();
  for (const f of facilities) {
    if (f.floor === floorKo && f.kind !== 'other' && !chips.has(f.kind)) {
      chips.set(f.kind, { kind: f.kind, label: getLocalizedText(f.label, lang) });
    }
  }
  return [...chips.values()].sort((a, b) => KIND_ORDER.get(a.kind)! - KIND_ORDER.get(b.kind)!);
}

export function summarizeFacilityIcons(chips: FacilityChip[], limit = FLOOR_ICON_LIMIT): FacilityIconSummary {
  return {
    shown: chips.slice(0, limit),
    extra: Math.max(0, chips.length - limit),
    label: chips.map((chip) => chip.label).join(', '),
  };
}

/** WHY: one connection stays a pill that opens its target, and several are a count, since naming them would not fit the row. */
export function summarizeConnections(connections: ConnectionChip[]): ConnectionSummary {
  if (connections.length === 0) return { kind: 'none' };
  if (connections.length === 1) return { kind: 'single', chip: connections[0] };
  return { kind: 'many', count: connections.length };
}

/** WHY: a name that holds the kind's own word is the server's `<building> <floor> <kind>` and says nothing more, so only a name that differs from it joins the line. */
export function facilityLinesOnFloor(facilities: BuildingFacility[], floorKo: string, lang: AppLanguage): FacilityLine[] {
  return facilities
    .filter((f) => f.floor === floorKo)
    .map((f) => {
      const label = getLocalizedText(f.label, lang).trim();
      const name = getLocalizedText(f.name, lang).trim();
      const namesMore = name !== '' && !name.toLowerCase().includes(label.toLowerCase());
      const parts = [label, namesMore ? name : '', f.spaceCd ?? ''].filter((part) => part !== '');
      return { id: f.id, kind: f.kind, text: parts.join(LABEL_SEPARATOR) };
    })
    .filter((line) => line.text !== '')
    .sort((a, b) => KIND_ORDER.get(a.kind)! - KIND_ORDER.get(b.kind)!);
}

export function inCodeOrder(spaces: FloorSpace[]): FloorSpace[] {
  return [...spaces].sort((a, b) => (a.spaceCd < b.spaceCd ? -1 : a.spaceCd > b.spaceCd ? 1 : 0));
}

export function toConnectionChipsByFloorBadge(
  connections: BuildingConnection[],
  lang: AppLanguage,
): Record<string, ConnectionChip[]> {
  const map = Object.create(null) as Record<string, ConnectionChip[]>;
  for (const conn of connections) {
    const fromBadge = floorBadge(getLocalizedText(conn.fromFloor, lang));
    const targetName = getLocalizedText(conn.targetName, lang);
    const toBadge = floorBadge(getLocalizedText(conn.toFloor, lang));
    (map[fromBadge] ??= []).push({
      label: `${targetName} ${toBadge}`,
      targetSkkuId: conn.targetSkkuId,
      toFloor: conn.toFloor.ko,
    });
  }
  return map;
}

export function toFloorRows(
  floors: FloorInfo[],
  facilities: BuildingFacility[],
  connections: BuildingConnection[],
  lang: AppLanguage,
): FloorRow[] {
  const chipsByBadge = toConnectionChipsByFloorBadge(connections, lang);
  return floors.map((floor, index) => {
    const badge = floorBadge(getLocalizedText(floor.floor, lang));
    const facilityChips = facilityChipsOnFloor(facilities, floor.floor.ko, lang);
    const connections = chipsByBadge[badge] ?? [];
    return {
      index,
      badge,
      label: floorLabel(floor, lang),
      facilityChips,
      facilityIcons: summarizeFacilityIcons(facilityChips),
      facilityLines: facilityLinesOnFloor(facilities, floor.floor.ko, lang),
      connections,
      connectionSummary: summarizeConnections(connections),
      rooms: inCodeOrder(floor.spaces),
    };
  });
}
