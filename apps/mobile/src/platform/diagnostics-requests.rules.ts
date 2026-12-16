import type { RequestOutcome, RequestTiming } from '@skkuverse/shared';
import type { DiagnosticReport } from './diagnostics.types';

/**
 * EVIDENCE: the launch's config request in 954 `app_ready` events of 3.6.2, read 2026-12-16: p50 0.4 s, and 1%
 * took 3 s or more (0.7% on iOS, 2.1% on Android). Every timeout is past it too, the shortest being 4 s.
 */
export const SLOW_REQUEST_MS = 3_000;

export type SlowRequestParams = {
  route: string;
  ms: number;
  outcome: Exclude<RequestOutcome, 'cancelled'>;
  retries: number;
};

export type InFrontSince = number | 'background';

/** WHY: a suspended app's clock runs on, so a call counts only when the app was in front from its start. */
export function slowRequestReport(
  { route, startedAt, ms, outcome, retryCount }: RequestTiming,
  inFrontSince: InFrontSince,
): DiagnosticReport | null {
  if (ms < SLOW_REQUEST_MS || outcome === 'cancelled') return null;
  if (inFrontSince === 'background' || inFrontSince > startedAt) return null;
  return { name: 'slow_request', params: { route, ms, outcome, retries: retryCount } };
}

/** WHY: a control-centre swipe is `inactive`, which suspends nothing, so only the background resets the clock. */
export function nextInFrontSince(inFrontSince: InFrontSince, state: string, now: number): InFrontSince {
  if (state === 'background') return 'background';
  return state === 'active' && inFrontSince === 'background' ? now : inFrontSince;
}
