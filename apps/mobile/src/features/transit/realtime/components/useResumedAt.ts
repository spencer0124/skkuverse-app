import { useEffect, useState } from 'react';
import { subscribeForeground } from '@/platform/clock';
import { resumedAt } from '../marker-geometry.rules';

export function useResumedAt(nowMs: number): number {
  const [foregroundAtMs, setForegroundAtMs] = useState(() => Date.now());
  useEffect(() => subscribeForeground(() => setForegroundAtMs(Date.now())), []);
  const [clock, setClock] = useState({ lastTickMs: nowMs, resumedAtMs: foregroundAtMs });
  if (clock.lastTickMs !== nowMs) {
    const next = resumedAt({ foregroundAtMs: clock.resumedAtMs, lastTickMs: clock.lastTickMs, nowMs });
    setClock({ lastTickMs: nowMs, resumedAtMs: next });
  }
  return Math.max(foregroundAtMs, clock.resumedAtMs);
}
