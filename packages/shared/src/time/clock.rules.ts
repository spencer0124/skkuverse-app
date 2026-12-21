/** `setTimeout` overflows past this delay and fires at once. */
export const MAX_TIMER_DELAY_MS = 2_147_483_647;

export function toAlignedEdge(now: number, everyMs: number): number | null {
  if (!Number.isFinite(everyMs) || everyMs <= 0) return null;
  return (Math.floor(now / everyMs) + 1) * everyMs;
}

export function toArmDelay(edge: number, now: number): number {
  return Math.min(Math.max(edge - now, 0), MAX_TIMER_DELAY_MS);
}
