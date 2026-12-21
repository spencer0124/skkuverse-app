import { getLocalizedText, type AppLanguage } from '@skkuverse/shared';
import type { BuildingSearchResult, FacilityKind, FloorInfo } from '../building.types';
import { floorIndexOfName, floorIndexOfSpace } from './floor-guide.rules';

export interface HitTarget {
  floorIndex: number;
  spaceCd: string | null;
}

export type InsideHit =
  | { kind: 'room'; key: string; code: string; name: string; target: HitTarget | null }
  | { kind: 'facility'; key: string; name: string; facilityKind: FacilityKind; label: string; target: HitTarget | null };

export interface InsideHitGroup {
  key: string;
  floorName: string;
  hits: InsideHit[];
}

function roomTarget(floors: FloorInfo[], spaceCd: string, floorKo: string): HitTarget | null {
  const floorIndex = floorIndexOfSpace(floors, spaceCd) ?? floorIndexOfName(floors, floorKo);
  return floorIndex === null ? null : { floorIndex, spaceCd };
}

function facilityTarget(floors: FloorInfo[], spaceCd: string | null, floorKo: string): HitTarget | null {
  const roomFloor = floorIndexOfSpace(floors, spaceCd ?? undefined);
  if (roomFloor !== null) return { floorIndex: roomFloor, spaceCd };
  const floorIndex = floorIndexOfName(floors, floorKo);
  return floorIndex === null ? null : { floorIndex, spaceCd: null };
}

export function toInsideHitGroups(result: BuildingSearchResult, floors: FloorInfo[], lang: AppLanguage): InsideHitGroup[] {
  const groups = new Map<string, InsideHitGroup>();
  const groupOf = (floorKo: string, floorName: string): InsideHitGroup => {
    const existing = groups.get(floorKo);
    if (existing) return existing;
    const created: InsideHitGroup = { key: floorKo, floorName, hits: [] };
    groups.set(floorKo, created);
    return created;
  };

  const roomCodes = new Set<string>();
  for (const space of result.spaces) {
    for (const item of space.items) {
      if (roomCodes.has(item.spaceCd)) continue;
      roomCodes.add(item.spaceCd);
      groupOf(item.floor.ko, getLocalizedText(item.floor, lang)).hits.push({
        kind: 'room',
        key: `room:${item.spaceCd}`,
        code: item.spaceCd,
        name: getLocalizedText(item.name, lang),
        target: roomTarget(floors, item.spaceCd, item.floor.ko),
      });
    }
  }
  for (const hit of result.facilities) {
    if (hit.spaceCd !== null && roomCodes.has(hit.spaceCd)) continue;
    groupOf(hit.floor.ko, getLocalizedText(hit.floor, lang)).hits.push({
      kind: 'facility',
      key: `facility:${hit.id}`,
      name: getLocalizedText(hit.name, lang),
      facilityKind: hit.kind,
      label: getLocalizedText(hit.label, lang),
      target: facilityTarget(floors, hit.spaceCd, hit.floor.ko),
    });
  }

  const order = (group: InsideHitGroup) => {
    const index = floorIndexOfName(floors, group.key);
    return index ?? Number.POSITIVE_INFINITY;
  };
  return [...groups.values()]
    .map((group) => ({ group, rank: order(group) }))
    .sort((a, b) => (a.rank === b.rank ? 0 : a.rank < b.rank ? -1 : 1))
    .map(({ group }) => ({
      ...group,
      hits: [...group.hits.filter((h) => h.kind === 'room'), ...group.hits.filter((h) => h.kind === 'facility')],
    }));
}

export type InsideSearchView = 'idle' | 'loading' | 'error' | 'empty' | 'results';

export function insideSearchView(
  query: string,
  state: { isFetching: boolean; isError: boolean; groups: InsideHitGroup[] | null },
): InsideSearchView {
  if (query.trim().length === 0) return 'idle';
  if (state.isError) return 'error';
  if (state.groups === null) return 'loading';
  if (state.groups.length === 0) return state.isFetching ? 'loading' : 'empty';
  return 'results';
}
