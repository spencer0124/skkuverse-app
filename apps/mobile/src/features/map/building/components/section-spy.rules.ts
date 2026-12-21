const SPY_TOLERANCE = 2;

export function activeSectionAt(tops: readonly (number | undefined)[], scrollY: number, maxScroll: number): number {
  if (tops.length === 0) return -1;
  if (maxScroll > 0 && scrollY >= maxScroll - 1) return tops.length - 1;
  let active = -1;
  for (let i = 0; i < tops.length; i++) {
    const top = tops[i];
    if (top !== undefined && top - SPY_TOLERANCE <= scrollY) active = i;
  }
  return active;
}

export type SpyState = { kind: 'following'; section: number } | { kind: 'held'; section: number; y: number };

export type SpyEvent =
  | { type: 'spy'; section: number; y: number }
  | { type: 'tap'; section: number; y: number; fromY: number }
  | { type: 'drag' };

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
    case 'spy':
      if (state.kind === 'held') {
        return event.section === state.section || landed(event.y, state.y)
          ? { kind: 'following', section: state.section }
          : state;
      }
      return event.section === state.section ? state : { kind: 'following', section: event.section };
  }
}

export function sectionScrollY(top: number, contentHeight: number, viewportHeight: number): number {
  const wanted = Math.max(0, top);
  if (viewportHeight <= 0) return wanted;
  return Math.min(wanted, Math.max(0, contentHeight - viewportHeight));
}

export function bottomSpacerHeight(viewportHeight: number, lastSectionHeight: number, trailingHeight: number): number {
  if (viewportHeight <= 0 || lastSectionHeight <= 0) return 0;
  return Math.max(0, viewportHeight - lastSectionHeight - trailingHeight);
}
