export type MapDetent = 'min' | 'mid' | 'max' | 'page';

export const MAP_DETENT_RANK: Readonly<Record<MapDetent, number>> = { min: 0, mid: 1, max: 2, page: 3 };

export function isRootPullDown(from: MapDetent, to: MapDetent, opening: MapDetent): boolean {
  const startedAtOrAboveOpening = MAP_DETENT_RANK[from] >= MAP_DETENT_RANK[opening];
  const endedBelowOpening = MAP_DETENT_RANK[to] < MAP_DETENT_RANK[opening];
  return startedAtOrAboveOpening && endedBelowOpening;
}

export const REVEAL: MapDetent = 'min';

export const MID_PERCENT = 55;

const REFERENCE_PHONE = { heightPt: 874, handlePt: 22, contentBottomPt: 99 } as const;

const REFERENCE_MIN_PERCENT = 24;

export const MIN_BODY_PT = Math.floor(
  (REFERENCE_PHONE.heightPt * REFERENCE_MIN_PERCENT) / 100 - REFERENCE_PHONE.handlePt - REFERENCE_PHONE.contentBottomPt,
);

export const STAND_IN_PERCENT = { min: REFERENCE_MIN_PERCENT, mid: MID_PERCENT, max: 80 } as const;

export const SHEET_CONTENT_BOTTOM = 32;

export const NAVER_LOGO_MARGIN = 9;

export const NAVER_LOGO_SIDE_MARGIN = 12;

const NAVER_WORDMARK_PT = 8;

const NAVER_WORDMARK_DROP_PT = 3;

const NAVER_WORDMARK_CLEAR_PT = 3;

export const NAVER_LOGO_HEIGHT = NAVER_WORDMARK_PT + NAVER_WORDMARK_DROP_PT + NAVER_WORDMARK_CLEAR_PT;

export const LOCATE_PARK: MapDetent = 'mid';

export const LEVEL_SURFACE: Readonly<Record<MapDetent, 'glass' | 'solid'>> = {
  min: 'glass',
  mid: 'glass',
  max: 'solid',
  page: 'solid',
};
