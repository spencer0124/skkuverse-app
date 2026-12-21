import type { SheetPosition } from '@skkuverse/sds';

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

export const CAMPUS_SHEET_POSITION = {
  kind: 'expandable',
  detents: ['small', 'medium', 'large'],
  initial: CAMPUS_SHEET_DETENTS.initial,
  heights: { small: `${FLOOR_PERCENT}%`, medium: `${MEDIUM_PERCENT}%` },
} as const satisfies SheetPosition;
