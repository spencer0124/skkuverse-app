import type { AnonFailure } from '@/features/auth/sign-in-errors.rules';
import { firstSinceLaunch } from '@/platform/analytics.rules';
import type { EventMap } from '@/platform/analytics.types';
import { gateMs, type GateSpans } from './launch-gates.rules';

export interface SplashLift {
  now: number;
  bootCheckMs: number | null;
  gates: GateSpans;
  signedIn: boolean;
  anonFailure: AnonFailure | null;
  firstLaunch: boolean;
}

export function createAppReadyReport(jsStartedAt: number): (lift: SplashLift) => EventMap['app_ready'] | null {
  const sinceJsStart = firstSinceLaunch(jsStartedAt);
  return (lift) => {
    const ms = sinceJsStart(lift.now);
    if (ms === undefined) return null;
    const failure = lift.signedIn ? null : (lift.anonFailure ?? null);
    return {
      ms,
      ...(lift.bootCheckMs !== null && { boot_check_ms: lift.bootCheckMs }),
      ...gateMs(lift.gates, lift.now),
      signed_in: lift.signedIn,
      ...(failure && { anon_result: failure.cls }),
      ...(failure?.acKind !== undefined && { ac_kind: failure.acKind }),
      first_launch: lift.firstLaunch,
    };
  };
}
