import { getLocalizedText, type AppLanguage } from '@skkuverse/shared';
import type { Building } from '../building.types';

export function buildingTitleOf(building: Pick<Building, 'campusLabel' | 'name'>, lang: AppLanguage): string {
  return `${building.campusLabel} ${getLocalizedText(building.name, lang)}`;
}
