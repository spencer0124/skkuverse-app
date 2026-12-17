import type { AppLanguage } from '@skkuverse/shared';
import type { CardMap, LatLng } from './boarding-map.rules';

export interface BoardingMapImages<Source> {
  coords: LatLng;
  sources: Readonly<Record<AppLanguage, Source>>;
}

/** WHY: about 0.1 m at Seoul's latitude, so a rounded copy of the same stop matches and a stop that moved does not. */
const COORD_TOLERANCE_DEG = 1e-6;

/** WHY: a still has its pin baked in, so it stands for a card with no walk or exit at the coordinates it was rendered for. */
export function pickBoardingMapImage<Source>(
  entries: readonly BoardingMapImages<Source>[],
  coords: LatLng,
  map: CardMap,
  lang: AppLanguage,
): Source | null {
  if (map.markers.length > 0 || map.paths.length > 0) return null;
  const entry = entries.find(
    (e) =>
      Math.abs(e.coords.lat - coords.lat) <= COORD_TOLERANCE_DEG &&
      Math.abs(e.coords.lng - coords.lng) <= COORD_TOLERANCE_DEG,
  );
  return entry ? entry.sources[lang] : null;
}
