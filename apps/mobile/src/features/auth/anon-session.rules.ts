import type { AppCheckFailureKind, AppCheckProbe } from '@/platform/app-check.rules';
import type { AnonFailure, AnonFailureClass } from './sign-in-errors.rules';

export type AnonTrigger = 'cold' | 'foreground' | 'retry' | 'signout' | 'delete' | 'manual' | 'request';

export type EnsureTrigger = Extract<AnonTrigger, 'cold' | 'signout' | 'delete'>;

export type SessionReason = 'connecting' | 'unavailable';

export type RetryLadder = 'transient' | 'throttled' | 'backoff' | 'quota' | 'unavailable';

interface Ladder {
  steps: readonly number[];
  steady: number;
  floor: number;
}

export const LADDERS: Record<RetryLadder, Ladder> = {
  transient: { steps: [5_000, 30_000, 120_000, 300_000], steady: 600_000, floor: 0 },
  throttled: { steps: [60_000, 300_000, 900_000], steady: 1_800_000, floor: 60_000 },
  backoff: { steps: [900_000], steady: 1_800_000, floor: 900_000 },
  quota: { steps: [120_000, 600_000], steady: 1_800_000, floor: 0 },
  unavailable: { steps: [60_000, 300_000, 900_000], steady: 1_800_000, floor: 0 },
};

export const RETRY_DELAYS_MS = LADDERS.transient.steps;
export const STEADY_DELAY_MS = LADDERS.transient.steady;

const JITTER_MIN = 0.5;
const JITTER_SPAN = 1.0;

export interface AnonAttemptReport {
  trigger: AnonTrigger;
  attempt: number;
  ms: number;
  result: 'ok' | AnonFailureClass;
  acKind?: AppCheckFailureKind | 'bounded';
  code?: string;
  error?: unknown;
}

export function probeStopsSignIn(kind: AppCheckFailureKind | 'bounded'): boolean {
  return kind === 'throttled' || kind === 'backoff';
}

function probeFailureOf(probe: AppCheckProbe | null): Pick<AnonAttemptReport, 'acKind' | 'code'> {
  if (!probe || probe.ok) return {};
  return { acKind: probe.kind, ...(probe.code !== undefined && { code: probe.code }) };
}

export interface AnonymousSessionDeps {
  hasUser: () => boolean;
  signIn: () => Promise<unknown>;
  probe: () => Promise<AppCheckProbe>;
  classify: (error: unknown, probe: AppCheckProbe | null) => AnonFailure;
  onAttempt: (report: AnonAttemptReport) => void;
  timeoutMs: number;
  now: () => number;
  setTimer: (fn: () => void, ms: number) => unknown;
  clearTimer: (handle: unknown) => void;
  random: () => number;
}

export interface AnonymousSession {
  ensure: (trigger?: EnsureTrigger) => Promise<boolean>;
  onForeground: () => void;
  retryNow: () => SessionReason;
  signInForRequest: () => Promise<boolean>;
  lastFailure: () => AnonFailure | null;
  pause: () => Promise<void>;
  resume: () => void;
}

export function retryDelay(
  retryIndex: number,
  random: () => number,
  ladder: RetryLadder = 'transient',
): number {
  const { steps, steady, floor } = LADDERS[ladder];
  const base = steps[retryIndex] ?? steady;
  return Math.max(floor, Math.round(base * (JITTER_MIN + random() * JITTER_SPAN)));
}

export function ladderFor(failure: AnonFailure): RetryLadder {
  if (failure.cls === 'quota') return 'quota';
  if (failure.cls !== 'app_check') return 'transient';
  switch (failure.acKind) {
    case 'throttled':
      return 'throttled';
    case 'backoff':
      return 'backoff';
    case 'rejected':
    case 'unsupported':
      return 'unavailable';
    default:
      return 'transient';
  }
}

function swallowLoggingFailure(log: () => void): void {
  try {
    log();
  } catch {
    return;
  }
}

export function createAnonymousSession(deps: AnonymousSessionDeps): AnonymousSession {
  let inFlight: Promise<boolean> | null = null;
  let issuedSignIn: Promise<unknown> | null = null;
  let timer: unknown = null;
  let retryIndex = 0;
  let ladder: RetryLadder = 'transient';
  let notBefore = 0;
  let pauseDepth = 0;
  let started = false;
  let attempts = 0;
  let lastFailure: AnonFailure | null = null;

  function cancelTimer() {
    if (timer !== null) {
      deps.clearTimer(timer);
      timer = null;
    }
  }

  function schedule() {
    if (pauseDepth > 0 || inFlight !== null || timer !== null || deps.hasUser()) return;
    timer = deps.setTimer(
      () => {
        timer = null;
        retryIndex++;
        void attempt('retry');
      },
      retryDelay(retryIndex, deps.random, ladder),
    );
  }

  function recordFailure(failure: AnonFailure) {
    const next = ladderFor(failure);
    if (next !== ladder) retryIndex = 0;
    ladder = next;
    notBefore = deps.now() + LADDERS[next].floor;
    lastFailure = failure;
  }

  function recordSuccess() {
    retryIndex = 0;
    ladder = 'transient';
    notBefore = 0;
    lastFailure = null;
  }

  function mayRetryNow(): boolean {
    return started && pauseDepth === 0 && inFlight === null && !deps.hasUser() && deps.now() >= notBefore;
  }

  function startProbe(): Promise<AppCheckProbe> {
    try {
      return deps.probe();
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function callSignIn(): Promise<unknown> {
    try {
      return Promise.resolve(deps.signIn());
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function attempt(trigger: AnonTrigger): Promise<boolean> {
    if (inFlight) return inFlight;
    // signInAnonymously replaces a signed-in Google user. Checked here, not when
    // scheduled, because a sign-in can land while the timer waits.
    if (pauseDepth > 0 || deps.hasUser()) return Promise.resolve(deps.hasUser());

    const startedAt = deps.now();
    const attemptNo = ++attempts;
    const report = (outcome: Omit<AnonAttemptReport, 'trigger' | 'attempt' | 'ms'>) => {
      swallowLoggingFailure(() =>
        deps.onAttempt({ trigger, attempt: attemptNo, ms: deps.now() - startedAt, ...outcome }),
      );
    };
    const failed = (error: unknown, probe: AppCheckProbe | null): false => {
      let failure: AnonFailure;
      try {
        failure = deps.classify(error, probe);
      } catch {
        failure = { cls: 'transient' };
      }
      recordFailure(failure);
      report({
        result: failure.cls,
        ...(failure.acKind !== undefined && { acKind: failure.acKind }),
        ...(failure.code !== undefined && { code: failure.code }),
        ...(error !== undefined && { error }),
      });
      return false;
    };

    const end = (ok: boolean): boolean => {
      inFlight = null;
      issuedSignIn = null;
      if (!ok) schedule();
      return ok;
    };

    inFlight = startProbe()
      .then(
        (probe): Promise<boolean> | boolean => {
          if (pauseDepth > 0 || deps.hasUser()) return deps.hasUser();
          if (!probe.ok && probeStopsSignIn(probe.kind)) return failed(undefined, probe);
          issuedSignIn = callSignIn();
          return issuedSignIn.then(
            () => {
              recordSuccess();
              report({ result: 'ok', ...probeFailureOf(probe) });
              return deps.hasUser();
            },
            (error: unknown) => failed(error, probe),
          );
        },
        (error: unknown): boolean => {
          if (pauseDepth > 0 || deps.hasUser()) return deps.hasUser();
          return failed(error, null);
        },
      )
      .then(end, () => end(false));
    return inFlight;
  }

  function bounded(run: () => Promise<boolean>): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      const handle = deps.setTimer(() => resolve(deps.hasUser()), deps.timeoutMs);
      void run().then((ok) => {
        deps.clearTimer(handle);
        resolve(ok);
      });
    });
  }

  return {
    ensure(trigger: EnsureTrigger = 'cold') {
      started = true;
      cancelTimer();
      return bounded(() => attempt(trigger));
    },

    signInForRequest() {
      if (deps.hasUser()) return Promise.resolve(true);
      if (inFlight === null && !mayRetryNow()) return Promise.resolve(false);
      cancelTimer();
      return bounded(() => attempt('request'));
    },

    onForeground() {
      if (!mayRetryNow()) return;
      cancelTimer();
      void attempt('foreground');
    },

    retryNow() {
      if (mayRetryNow()) {
        cancelTimer();
        void attempt('manual');
      }
      return ladder === 'unavailable' ? 'unavailable' : 'connecting';
    },

    lastFailure: () => lastFailure,

    async pause() {
      pauseDepth++;
      cancelTimer();
      if (issuedSignIn) await inFlight;
    },

    resume() {
      pauseDepth = Math.max(0, pauseDepth - 1);
      schedule();
    },
  };
}
