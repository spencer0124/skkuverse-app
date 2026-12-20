/** WHY: a scroll to a section lands within a pixel of its top, so the chip tapped reads as on. */
const SPY_TOLERANCE = 2;

/**
 * WHY: the section whose top has reached the top of the list, and the last one at the end of the list, which cannot
 * scroll further. A top not yet measured is `Infinity`; none is on until a section is measured.
 */
export function activeSectionAt(tops: readonly number[], scrollY: number, maxScroll: number): number {
  if (tops.length === 0) return -1;
  if (maxScroll > 0 && scrollY >= maxScroll - 1) return tops.length - 1;
  let active = -1;
  for (let i = 0; i < tops.length; i++) {
    if (tops[i] - SPY_TOLERANCE <= scrollY) active = i;
  }
  return active;
}

export type SpyState = { kind: 'following'; section: number } | { kind: 'held'; section: number; y: number };

export type SpyEvent =
  | { type: 'spy'; section: number; y: number }
  | { type: 'tap'; section: number; y: number; fromY: number }
  | { type: 'drag' };

// WHY: an offset converted from pixels can miss a hold's `y` by a fraction.
const LANDED_TOLERANCE = 1;

const landed = (y: number, target: number) => Math.abs(y - target) <= LANDED_TOLERANCE;

/**
 * WHY: a tapped chip stays on while the list scrolls to its section, even when that section cannot reach the top and
 * another reads as active there; a drag ends the hold. An unchanged state is returned as the same object.
 */
export function spyReduce(state: SpyState, event: SpyEvent): SpyState {
  switch (event.type) {
    case 'tap':
      return landed(event.fromY, event.y)
        ? { kind: 'following', section: event.section }
        : { kind: 'held', section: event.section, y: event.y };
    case 'drag':
      return state.kind === 'held' ? { kind: 'following', section: state.section } : state;
    case 'spy':
      if (state.kind === 'held') {
        return event.section === state.section || landed(event.y, state.y)
          ? { kind: 'following', section: state.section }
          : state;
      }
      return event.section === state.section ? state : { kind: 'following', section: event.section };
  }
}

/**
 * QUIRK(ios): `scrollTo` hands the offset straight to `setContentOffset:animated:`, which does not clamp, so a
 * section the list cannot bring to the top would scroll into blank space.
 */
export function sectionScrollY(top: number, contentHeight: number, viewportHeight: number): number {
  const wanted = Math.max(0, top);
  if (viewportHeight <= 0) return wanted;
  return Math.min(wanted, Math.max(0, contentHeight - viewportHeight));
}

/**
 * WHY: the last section reaches the top of the list only when a viewport's height lies below its top; the spacer is
 * what the section and the padding after it leave short. Nothing is added before both are measured.
 */
export function bottomSpacerHeight(viewportHeight: number, lastSectionHeight: number, trailingHeight: number): number {
  if (viewportHeight <= 0 || lastSectionHeight <= 0) return 0;
  return Math.max(0, viewportHeight - lastSectionHeight - trailingHeight);
}

/** WHY: how far the header has shrunk, from 0 at the top of the list to 1 once `distance` has scrolled by. */
export function collapseProgress(scrollY: number, distance: number): number {
  return Math.min(1, Math.max(0, scrollY / distance));
}
