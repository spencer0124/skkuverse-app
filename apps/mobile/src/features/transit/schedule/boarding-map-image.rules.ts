import type { AppLanguage } from '@skkuverse/shared';
import type { CardMap, LatLng } from './boarding-map.rules';

export interface BoardingMapImages<Source> {
  coords: LatLng;
  sources: Readonly<Record<AppLanguage, Source>>;
}

const COORD_TOLERANCE_DEG = 1e-6;

function isPinOnlyCard(map: CardMap): boolean {
  return map.markers.length === 0 && map.paths.length === 0;
}

export function pickPinOnlyCardImage<Source>(
  entries: readonly BoardingMapImages<Source>[],
  coords: LatLng,
  map: CardMap,
  lang: AppLanguage,
): Source | null {
  if (!isPinOnlyCard(map)) return null;
  const entry = entries.find(
    (e) =>
      Math.abs(e.coords.lat - coords.lat) <= COORD_TOLERANCE_DEG &&
      Math.abs(e.coords.lng - coords.lng) <= COORD_TOLERANCE_DEG,
  );
  return entry ? entry.sources[lang] : null;
}
