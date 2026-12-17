import type { EventMap } from '@/platform/analytics.types';
import { gateMs, pendingGates, type GateSpans } from './launch-gates.rules';
import type { LaunchPhase } from './launch-splash.rules';

/** WHY: an update check (10 s) and a config request (two 5 s tries) bound a repeat launch near 11 s, so a launch past 15 s is a first run or waits on something unbounded. */
export const LAUNCH_STUCK_AFTER_MS = 15_000;

/** WHY: the force-update and error screens replace the splash, so a launch on either is not behind it. */
export type LaunchStuckPhase = Exclude<LaunchPhase, 'forceUpdate' | 'error'>;

export function isBehindSplash(phase: LaunchPhase): phase is LaunchStuckPhase {
  return phase !== 'forceUpdate' && phase !== 'error';
}

export interface StuckLook {
  now: number;
  phase: LaunchPhase;
  spans: GateSpans;
  firstLaunch: boolean;
}

export interface LaunchStuckWatch {
  /** WHY: idempotent, so a state read at mount and the change event that follows it agree. */
  setActive: (now: number, active: boolean) => void;
  /** WHY: foreground time left before the report is due, or null when there is nothing to arm: paused or closed. */
  msLeft: (now: number) => number | null;
  /** WHY: the launch is over, whether the splash lifted or a screen replaced it. */
  close: () => void;
  report: (look: StuckLook) => EventMap['launch_stuck'] | null;
}

/**
 * WHY: one per JS runtime, at module scope, and the clock runs from the bundle's evaluation like `app_ready.ms`, but
 * only while the app is in the foreground. A later splash, shown again for a reload, is not a launch.
 */
export function createLaunchStuckWatch(startedAt: number, active: boolean): LaunchStuckWatch {
  let spentMs = 0;
  let activeSince = active ? startedAt : null;
  let closed = false;

  const foregroundMs = (now: number) => spentMs + (activeSince === null ? 0 : Math.max(0, now - activeSince));

  return {
    setActive(now, isActive) {
      if (isActive && activeSince === null) {
        activeSince = now;
      } else if (!isActive && activeSince !== null) {
        spentMs = foregroundMs(now);
        activeSince = null;
      }
    },
    msLeft: (now) => (closed || activeSince === null ? null : Math.max(0, LAUNCH_STUCK_AFTER_MS - foregroundMs(now))),
    close() {
      closed = true;
    },
    report({ now, phase, spans, firstLaunch }) {
      if (closed) return null;
      if (!isBehindSplash(phase)) {
        closed = true;
        return null;
      }
      if (foregroundMs(now) < LAUNCH_STUCK_AFTER_MS) return null;
      closed = true;
      return {
        ms: Math.max(0, now - startedAt),
        phase,
        pending: pendingGates(spans).join(',') || 'none',
        first_launch: firstLaunch,
        ...gateMs(spans, now),
      };
    },
  };
}
