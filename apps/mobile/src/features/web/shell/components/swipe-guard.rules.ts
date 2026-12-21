export function stableHeaderHeight(prev: number, reported: number, transitioning: boolean): number {
  const valid = Number.isFinite(reported) && reported > 0;
  if (prev > 0 && (transitioning || !valid)) return prev;
  return valid ? reported : prev;
}

export const RESTORE_MIN_OFFSET = 50;

export function scrollToRestore(before: number, after: number): number | null {
  if (!Number.isFinite(before) || !Number.isFinite(after)) return null;
  if (before < RESTORE_MIN_OFFSET) return null;
  if (after >= before / 2) return null;
  return Math.round(before);
}
