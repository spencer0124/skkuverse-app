/**
 * WHY: what a launch waits on before the splash can lift. `anon_sign_in` runs inside `init`, and App Check has no gate
 * of its own: `setupAppCheck` returns at once, and its token wait is the sign-in's probe. SEE: docs/explanation/analytics.md
 */
export const LAUNCH_GATES = ['ota_check', 'init', 'anon_sign_in', 'app_config'] as const;

export type LaunchGate = (typeof LAUNCH_GATES)[number];

export type LaunchGateMs = { [G in LaunchGate as `${G}_ms`]?: number };

export interface GateSpan {
  readonly startedAt: number;
  readonly endedAt: number | null;
}

export type GateSpans = Readonly<Partial<Record<LaunchGate, GateSpan>>>;

export interface LaunchGates {
  start: (gate: LaunchGate) => void;
  end: (gate: LaunchGate) => void;
  /** WHY: hands the work back as it came, so a caller's await and its rejection are unchanged. */
  time: <T>(gate: LaunchGate, work: Promise<T>) => Promise<T>;
  spans: () => GateSpans;
}

/** WHY: the first start and the first end win, so a gate that the launch passes twice is measured once. */
export function createLaunchGates(now: () => number): LaunchGates {
  let spans: GateSpans = {};
  const start = (gate: LaunchGate) => {
    if (spans[gate]) return;
    spans = { ...spans, [gate]: { startedAt: now(), endedAt: null } };
  };
  const end = (gate: LaunchGate) => {
    const span = spans[gate];
    if (!span || span.endedAt !== null) return;
    spans = { ...spans, [gate]: { ...span, endedAt: now() } };
  };
  return {
    start,
    end,
    time: (gate, work) => {
      start(gate);
      const done = () => end(gate);
      work.then(done, done);
      return work;
    },
    spans: () => spans,
  };
}

/** WHY: a gate never started is pending too, since the launch has not got past it. */
export function pendingGates(spans: GateSpans): LaunchGate[] {
  return LAUNCH_GATES.filter((gate) => spans[gate]?.endedAt == null);
}

/** WHY: how long each started gate has run, to its end or to `now`, so one function serves a lift and a stall. */
export function gateMs(spans: GateSpans, now: number): LaunchGateMs {
  const out: LaunchGateMs = {};
  for (const gate of LAUNCH_GATES) {
    const span = spans[gate];
    if (span) out[`${gate}_ms`] = Math.max(0, (span.endedAt ?? now) - span.startedAt);
  }
  return out;
}
