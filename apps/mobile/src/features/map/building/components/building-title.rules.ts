import { getLocalizedText, type AppLanguage } from '@skkuverse/shared';
import type { Building } from '../building.types';

/** WHY: the sheet's header and the page that its calendar opens name a building the same way. */
export function buildingTitleOf(building: Pick<Building, 'campusLabel' | 'name'>, lang: AppLanguage): string {
  return `${building.campusLabel} ${getLocalizedText(building.name, lang)}`;
}
