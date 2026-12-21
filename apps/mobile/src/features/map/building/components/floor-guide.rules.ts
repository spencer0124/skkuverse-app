import { floorBadge, getLocalizedText, t, type AppLanguage } from '@skkuverse/shared';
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

export interface ConnectionChip {
  label: string;
  targetSkkuId: number;
  toFloor: string;
}

export interface FacilityChip {
  kind: FacilityIconKind;
  label: string;
}

export const FLOOR_ICON_LIMIT = 3;

export interface FacilityIconSummary {
  shown: FacilityChip[];
  extra: number;
  label: string;
}

export type ConnectionSummary =
  | { kind: 'none' }
  | { kind: 'single'; chip: ConnectionChip }
  | { kind: 'many'; count: number };

export type FloorFactValue = { kind: 'text'; text: string } | { kind: 'links'; links: ConnectionChip[] };

export interface FloorFact {
  key: string;
  label: string;
  value: FloorFactValue;
}

export interface FloorRow {
  index: number;
  badge: string;
  label: string;
  facilityChips: FacilityChip[];
  facilityIcons: FacilityIconSummary;
  facts: FloorFact[];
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

export function floorLabel(floor: FloorInfo, lang: AppLanguage): string {
  const name = getLocalizedText(floor.floor, lang);
  return lang === 'ko' && floor.departments.length > 0 ? floor.departments.join(LABEL_SEPARATOR) : name;
}

const KIND_ORDER = new Map<FacilityKind, number>(FACILITY_KINDS.map((kind, i) => [kind, i]));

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

export function summarizeConnections(connections: ConnectionChip[]): ConnectionSummary {
  if (connections.length === 0) return { kind: 'none' };
  if (connections.length === 1) return { kind: 'single', chip: connections[0] };
  return { kind: 'many', count: connections.length };
}

function whereIs(facility: BuildingFacility, lang: AppLanguage): string {
  const label = getLocalizedText(facility.label, lang).trim();
  const name = getLocalizedText(facility.name, lang).trim();
  const namesMore = name !== '' && !name.toLowerCase().includes(label.toLowerCase());
  return [namesMore ? name : '', facility.spaceCd ?? ''].filter((part) => part !== '').join(' ');
}

export function facilityFactsOnFloor(facilities: BuildingFacility[], floorKo: string, lang: AppLanguage): FloorFact[] {
  const groups = new Map<string, { kind: FacilityKind; label: string; places: string[] }>();
  for (const f of facilities) {
    const label = getLocalizedText(f.label, lang).trim();
    if (f.floor !== floorKo || label === '') continue;
    const key = f.kind === 'other' ? `other:${f.label.ko}` : f.kind;
    const group = groups.get(key) ?? { kind: f.kind, label, places: [] };
    const place = whereIs(f, lang);
    if (place !== '' && !group.places.includes(place)) group.places.push(place);
    groups.set(key, group);
  }
  return [...groups.entries()]
    .sort(([, a], [, b]) => KIND_ORDER.get(a.kind)! - KIND_ORDER.get(b.kind)!)
    .map(([key, group]) => ({
      key,
      label: group.label,
      value: { kind: 'text', text: group.places.length > 0 ? group.places.join(LABEL_SEPARATOR) : t(lang, 'building.accessibilityAvailable') },
    }));
}

export function connectionFactsOf(connections: ConnectionChip[], lang: AppLanguage): FloorFact[] {
  if (connections.length < 2) return [];
  return [{ key: 'connections', label: t(lang, 'building.floorConnections'), value: { kind: 'links', links: connections } }];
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
      facts: [...facilityFactsOnFloor(facilities, floor.floor.ko, lang), ...connectionFactsOf(connections, lang)],
      connections,
      connectionSummary: summarizeConnections(connections),
      rooms: inCodeOrder(floor.spaces),
    };
  });
}
