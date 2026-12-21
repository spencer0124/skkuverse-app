import type { RequestOutcome, RequestTiming } from '@skkuverse/shared';
import type { DiagnosticReport } from './diagnostics.types';

export const SLOW_REQUEST_MS = 3_000;

export type SlowRequestParams = {
  route: string;
  ms: number;
  outcome: Exclude<RequestOutcome, 'cancelled'>;
  retries: number;
};

export type InFrontSince = number | 'background';

export function slowRequestReport(
  { route, startedAt, ms, outcome, retryCount }: RequestTiming,
  inFrontSince: InFrontSince,
): DiagnosticReport | null {
  if (ms < SLOW_REQUEST_MS || outcome === 'cancelled') return null;
  if (inFrontSince === 'background' || inFrontSince > startedAt) return null;
  return { name: 'slow_request', params: { route, ms, outcome, retries: retryCount } };
}

export function nextInFrontSince(inFrontSince: InFrontSince, state: string, now: number): InFrontSince {
  if (state === 'background') return 'background';
  return state === 'active' && inFrontSince === 'background' ? now : inFrontSince;
}
