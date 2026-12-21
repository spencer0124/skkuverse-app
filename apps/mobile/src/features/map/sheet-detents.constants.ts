export type MapDetent = 'min' | 'mid' | 'max' | 'page';

export const MAP_DETENT_RANK: Readonly<Record<MapDetent, number>> = { min: 0, mid: 1, max: 2, page: 3 };

export const REVEAL: MapDetent = 'min';

export const MID_PERCENT = 55;

export const MIN_BODY_PT = 88;

export const STAND_IN_PERCENT = { min: 24, mid: MID_PERCENT, max: 80 } as const;

export const SHEET_CONTENT_BOTTOM = 32;

export const NAVER_LOGO_MARGIN = 9;

export const NAVER_LOGO_SIDE_MARGIN = 12;

export const NAVER_LOGO_HEIGHT = 14;

export const LOCATE_PARK: MapDetent = 'mid';

export const LEVEL_SURFACE: Readonly<Record<MapDetent, 'glass' | 'solid'>> = {
  min: 'glass',
  mid: 'glass',
  max: 'solid',
  page: 'solid',
};
