import type { Campus } from '@skkuverse/shared';
import { getHsscBuildingName } from '@/features/hssc/building-names.constants';
import type { BuildingConnection } from '../building.types';

export interface ConnectedBuilding {
  skkuId: number;
  nameKo: string;
  displayNo: string | null;
}

/** WHY: a building joined at several floors is one badge in the row, in the order the server first names it. */
export function toConnectedBuildings(connections: BuildingConnection[]): ConnectedBuilding[] {
  const seen = new Map<number, ConnectedBuilding>();
  for (const c of connections) {
    if (!seen.has(c.targetSkkuId)) {
      seen.set(c.targetSkkuId, { skkuId: c.targetSkkuId, nameKo: c.targetName.ko, displayNo: c.targetDisplayNo ?? null });
    }
  }
  return [...seen.values()];
}

/**
 * WHY: the floor map draws the HSSC campus alone, and a building of the other campus can share a name with one
 * on it, as the student centers do.
 */
export function hsscNameOf(campus: Campus, nameKo: string): string | null {
  return campus === 'hssc' ? getHsscBuildingName(nameKo) : null;
}
