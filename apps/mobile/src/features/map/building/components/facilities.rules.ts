import { floorBadge, getLocalizedText, type AppLanguage } from '@skkuverse/shared';
import { FACILITY_KINDS } from '../building.constants';
import type { BuildingFacility, FloorInfo } from '../building.types';
import { LABEL_SEPARATOR } from './floor-guide.rules';

export interface FacilityRow {
  key: string;
  label: string;
  /** WHY: empty when SKKU gave none of this kind's rows a floor. */
  floors: string;
}

/** WHY: a basement sorts below the ground floor, the deepest first. */
export function floorOrderOf(nameKo: string): number {
  const basement = nameKo.match(/지하\s*(\d+)/);
  if (basement) return -Number(basement[1]);
  const num = nameKo.match(/(\d+)/);
  return num ? Number(num[1]) : 0;
}

function floorName(nameKo: string, floors: FloorInfo[], lang: AppLanguage): string {
  const listed = floors.find((f) => f.floor.ko === nameKo);
  if (listed) return getLocalizedText(listed.floor, lang);
  return lang === 'ko' ? nameKo : floorBadge(nameKo);
}

/** WHY: a kind groups its rows into one line; `other` rows differ by what they are, so each label is its own line, after the known kinds. */
export function toFacilityRows(facilities: BuildingFacility[], floors: FloorInfo[], lang: AppLanguage): FacilityRow[] {
  const groups = new Map<string, { order: number; label: string; floors: Set<string> }>();
  for (const f of facilities) {
    const label = getLocalizedText(f.label, lang);
    const key = f.kind === 'other' ? `other:${f.label.ko}` : f.kind;
    const group = groups.get(key) ?? { order: FACILITY_KINDS.indexOf(f.kind), label, floors: new Set<string>() };
    if (f.floor !== null) group.floors.add(f.floor);
    groups.set(key, group);
  }
  return [...groups.entries()]
    .sort(([, a], [, b]) => a.order - b.order)
    .map(([key, group]) => ({
      key,
      label: group.label,
      floors: [...group.floors]
        .sort((a, b) => floorOrderOf(a) - floorOrderOf(b))
        .map((nameKo) => floorName(nameKo, floors, lang))
        .join(LABEL_SEPARATOR),
    }));
}
