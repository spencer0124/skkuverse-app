import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { toAlignedEdge, toArmDelay } from '@skkuverse/shared';

const STALE_AFTER_MS = 1000;

export function armClock(
  now: number,
  nextEdge: (now: number) => number | null,
  onTick: (now: number) => void,
): () => void {
  const wall = Date.now();
  const edge = wall - now > STALE_AFTER_MS ? wall : nextEdge(now);
  if (edge === null) return () => {};
  let timer: ReturnType<typeof setTimeout>;
  const arm = (from: number) => {
    timer = setTimeout(() => {
      const at = Date.now();
      if (at < edge) arm(at);
      else onTick(at);
    }, toArmDelay(edge, from));
  };
  arm(wall);
  return () => clearTimeout(timer);
}

export function subscribeForeground(onActive: () => void): () => void {
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') onActive();
  });
  return () => subscription.remove();
}

export function readNowOutsideRender(): number {
  return Date.now();
}

type NextEdge = (now: number) => number | null;

export interface ClockState {
  now: number;
  nextEdge: NextEdge;
}

export function toClockState(clock: ClockState, nextEdge: NextEdge, readWall: () => number): ClockState {
  return clock.nextEdge === nextEdge ? clock : { now: readWall(), nextEdge };
}

export function useClock(nextEdge: NextEdge): number {
  const [clock, setClock] = useState<ClockState>(() => ({ now: Date.now(), nextEdge }));
  const current = toClockState(clock, nextEdge, Date.now);
  if (current !== clock) setClock(current);
  const { now } = current;
  useEffect(() => armClock(now, nextEdge, (at) => setClock({ now: at, nextEdge })), [now, nextEdge]);
  useEffect(
    () => subscribeForeground(() => setClock((prev) => ({ now: Date.now(), nextEdge: prev.nextEdge }))),
    [],
  );
  return now;
}

export function useNow(everyMs: number): number {
  const nextEdge = useCallback((now: number) => toAlignedEdge(now, everyMs), [everyMs]);
  return useClock(nextEdge);
}
