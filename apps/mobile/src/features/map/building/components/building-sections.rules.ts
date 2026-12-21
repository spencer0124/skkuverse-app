import { SdsSpacing, type TranslationKey } from '@skkuverse/shared';

export const SECTION_IDS = ['calendar', 'indoorMap', 'floors', 'facilities', 'accessibility', 'info'] as const;

export type SectionId = (typeof SECTION_IDS)[number];

export const SECTION_GAP = SdsSpacing.x4;

export const SECTION_TITLE_KEYS: Readonly<Record<SectionId, TranslationKey>> = {
  calendar: 'building.calendar',
  indoorMap: 'building.indoorMap',
  floors: 'building.floorGuide',
  facilities: 'building.facilities',
  accessibility: 'building.accessibility',
  info: 'building.buildingInfo',
};

export interface SectionPresence {
  hasCalendar: boolean;
  onHsscMap: boolean;
  hasFloors: boolean;
  hasFacilities: boolean;
}

export function visibleSections({ hasCalendar, onHsscMap, hasFloors, hasFacilities }: SectionPresence): SectionId[] {
  const shown: Record<SectionId, boolean> = {
    calendar: hasCalendar,
    indoorMap: onHsscMap,
    floors: hasFloors,
    facilities: hasFacilities,
    accessibility: true,
    info: true,
  };
  return SECTION_IDS.filter((id) => shown[id]);
}

export function chipScrollX(chip: { x: number; width: number }, scrollX: number, viewportWidth: number, margin: number): number | null {
  if (viewportWidth <= 0) return null;
  if (chip.x - margin < scrollX) return Math.max(0, chip.x - margin);
  if (chip.x + chip.width + margin > scrollX + viewportWidth) return chip.x + chip.width + margin - viewportWidth;
  return null;
}
