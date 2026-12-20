import { SdsSpacing, type TranslationKey } from '@skkuverse/shared';

/** WHY: the order of the sheet's sections, which the chips follow; a section not listed here has no chip. */
export const SECTION_IDS = ['calendar', 'indoorMap', 'floors', 'facilities', 'accessibility', 'info'] as const;

export type SectionId = (typeof SECTION_IDS)[number];

/** WHY: the gap above every section but the first, which a jump scrolls under the pinned header so its hairline does not sit beside the header's own. */
export const SECTION_GAP = SdsSpacing.x4;

/** WHY: a section's heading and its chip read the same words. */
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

/** WHY: accessibility and building info always show; the other sections show only when they have something to say. */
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

/** WHY: a chip scrolls into the row only when part of it is hidden, and then to a margin from the edge it came in from. */
export function chipScrollX(chip: { x: number; width: number }, scrollX: number, viewportWidth: number, margin: number): number | null {
  if (viewportWidth <= 0) return null;
  if (chip.x - margin < scrollX) return Math.max(0, chip.x - margin);
  if (chip.x + chip.width + margin > scrollX + viewportWidth) return chip.x + chip.width + margin - viewportWidth;
  return null;
}
