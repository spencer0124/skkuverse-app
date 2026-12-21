import { STATION_ROW_HEIGHT } from './marker-geometry.rules';
import type { LineSection } from './line.rules';

export function activeSectionAt(offsets: readonly number[], scrollTop: number, maxScroll: number): number {
  if (offsets.length === 0) return -1;
  if (scrollTop >= maxScroll) return offsets.length - 1;
  for (let i = offsets.length; i--; ) {
    const next = offsets[i + 1];
    if (scrollTop >= offsets[i]! && (next === undefined || scrollTop < next)) return i;
  }
  return 0;
}

export const SPY_OFFSET = STATION_ROW_HEIGHT / 2;

export function sectionOffsets(sections: readonly LineSection[], rowHeight: number): number[] {
  return sections.map((s) => s.firstRow * rowHeight);
}

export type SpyState = { kind: 'following'; section: number } | { kind: 'held'; section: number; y: number };

export type SpyEvent =
  | { type: 'spy'; section: number; y: number }
  | { type: 'tap'; section: number; y: number; fromY: number }
  | { type: 'drag' }
  | { type: 'top' };

const LANDED_TOLERANCE = 1;

const landed = (y: number, target: number) => Math.abs(y - target) <= LANDED_TOLERANCE;

export function spyReduce(state: SpyState, event: SpyEvent): SpyState {
  switch (event.type) {
    case 'tap':
      return landed(event.fromY, event.y)
        ? { kind: 'following', section: event.section }
        : { kind: 'held', section: event.section, y: event.y };
    case 'drag':
      return state.kind === 'held' ? { kind: 'following', section: state.section } : state;
    case 'top':
      return state.kind === 'following' && state.section === 0 ? state : { kind: 'following', section: 0 };
    case 'spy':
      if (state.kind === 'held') {
        return event.section === state.section || landed(event.y, state.y)
          ? { kind: 'following', section: state.section }
          : state;
      }
      return event.section === state.section ? state : { kind: 'following', section: event.section };
  }
}

export type TabPressScroll = { kind: 'scroll'; y: number } | { kind: 'hold'; y: number };

export function tabPressScroll(atTop: boolean, y: number): TabPressScroll {
  return atTop ? { kind: 'scroll', y } : { kind: 'hold', y };
}

export function landingY(offset: number, contentHeight: number, viewportHeight: number): number {
  if (viewportHeight <= 0) return offset;
  return Math.min(offset, Math.max(0, contentHeight - viewportHeight));
}

export type ListMeasure = { viewport: number; rowsHeight: number; sectionOffsets: readonly number[] };

export function listBottomPadding(base: number, { viewport, rowsHeight, sectionOffsets }: ListMeasure): number {
  const lastSection = sectionOffsets.length > 1 ? sectionOffsets[sectionOffsets.length - 1] : undefined;
  if (lastSection === undefined || viewport <= 0 || rowsHeight <= 0) return base;
  return Math.max(base, viewport - (rowsHeight - lastSection));
}
