import type { EventMap } from '@/platform/analytics.types';
import { OTA_TIMEOUT_MS } from '@/platform/ota.rules';
import { API_TIMEOUT_MS } from '@skkuverse/shared';
import { gateMs, pendingGates, type GateSpans } from './launch-gates.rules';
import type { LaunchPhase } from './launch-splash.rules';

export const LAUNCH_STUCK_AFTER_MS = OTA_TIMEOUT_MS + API_TIMEOUT_MS.boot;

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
  setActive: (now: number, active: boolean) => void;
  msLeft: (now: number) => number | null;
  close: () => void;
  report: (look: StuckLook) => EventMap['launch_stuck'] | null;
}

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
