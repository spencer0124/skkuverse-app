export interface ScrollRestoreInput {
  pending: number;
  contentHeight: number;
  viewportHeight: number;
  settled: boolean;
}

export function decideScrollRestore({ pending, contentHeight, viewportHeight, settled }: ScrollRestoreInput): {
  scrollTo: number | null;
  done: boolean;
} {
  if (pending <= 0) return { scrollTo: null, done: true };
  if (viewportHeight <= 0) return { scrollTo: null, done: false };
  if (contentHeight >= pending + viewportHeight) return { scrollTo: pending, done: true };
  if (!settled) return { scrollTo: null, done: false };
  return { scrollTo: Math.max(0, contentHeight - viewportHeight), done: true };
}

export function rideKey(optionId: string, index: number): string {
  return `${optionId}:${index}`;
}
