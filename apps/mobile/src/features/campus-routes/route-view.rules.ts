export interface ScrollRestoreInput {
  pending: number;
  contentHeight: number;
  viewportHeight: number;
  settled: boolean;
}

interface ScrollRestoreDecision {
  scrollTo: number | null;
  done: boolean;
}

const KEEP_WAITING: ScrollRestoreDecision = { scrollTo: null, done: false };
const NOTHING_TO_RESTORE: ScrollRestoreDecision = { scrollTo: null, done: true };

export function decideScrollRestore({ pending, contentHeight, viewportHeight, settled }: ScrollRestoreInput): ScrollRestoreDecision {
  if (pending <= 0) return NOTHING_TO_RESTORE;
  if (viewportHeight <= 0) return KEEP_WAITING;
  const contentReachesOffset = contentHeight >= pending + viewportHeight;
  if (contentReachesOffset) return { scrollTo: pending, done: true };
  if (!settled) return KEEP_WAITING;
  const furthestOffset = Math.max(0, contentHeight - viewportHeight);
  return { scrollTo: furthestOffset, done: true };
}

export function rideKey(optionId: string, index: number): string {
  return `${optionId}:${index}`;
}
