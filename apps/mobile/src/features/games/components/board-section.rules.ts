export type BoardSectionLayout = { kind: 'open' } | { kind: 'carouselPage'; reserveMine: boolean };

export const OPEN_LAYOUT: BoardSectionLayout = { kind: 'open' };

export interface BoardSectionPlan {
  refetchOnMount: boolean;
  dropsGapLine: boolean;
  fixedRows: number | null;
}

export function boardSectionPlan(layout: BoardSectionLayout, limit: number): BoardSectionPlan {
  if (layout.kind === 'open') return { refetchOnMount: true, dropsGapLine: false, fixedRows: null };
  return { refetchOnMount: false, dropsGapLine: true, fixedRows: limit + (layout.reserveMine ? 1 : 0) };
}
