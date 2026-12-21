import { useEffect, useState } from 'react';
import { subscribeForeground } from '@/platform/clock';
import { resumedAt } from '../marker-geometry.rules';

interface TickClock {
  lastTickMs: number;
  resumedAtMs: number;
}

function ticked(clock: TickClock, nowMs: number): TickClock {
  if (clock.lastTickMs === nowMs) return clock;
  return {
    lastTickMs: nowMs,
    resumedAtMs: resumedAt({ foregroundAtMs: clock.resumedAtMs, lastTickMs: clock.lastTickMs, nowMs }),
  };
}

function useStateAdjustedWhileRendering<S>(initial: S, adjust: (state: S) => S): S {
  const [state, setState] = useState(initial);
  const adjusted = adjust(state);
  if (adjusted !== state) setState(adjusted);
  return adjusted;
}

export function useResumedAt(nowMs: number): number {
  const [foregroundAtMs, setForegroundAtMs] = useState(() => Date.now());
  useEffect(() => subscribeForeground(() => setForegroundAtMs(Date.now())), []);
  const clock = useStateAdjustedWhileRendering({ lastTickMs: nowMs, resumedAtMs: foregroundAtMs }, (current) =>
    ticked(current, nowMs),
  );
  return Math.max(foregroundAtMs, clock.resumedAtMs);
}
