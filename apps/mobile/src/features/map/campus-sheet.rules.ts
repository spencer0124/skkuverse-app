export type CampusSheetPercents = readonly [small: number, medium: number];

export interface CampusSheetDetents {
  percents: CampusSheetPercents;
  initial: 'small' | 'medium';
}

const FLOOR_PERCENT = 24;

const MEDIUM_PERCENT = 42;

export const CAMPUS_SHEET_DETENTS: CampusSheetDetents = {
  percents: [FLOOR_PERCENT, MEDIUM_PERCENT],
  initial: 'small',
};
