import { kstMinutesOfDay } from '@skkuverse/shared';

export type Countdown = { kind: 'arriving' } | { kind: 'in'; minutes: number } | { kind: 'at'; time: string };

export const CLOCK_TIME_FROM_MINUTES = 60;

export function countdown(arrivalAt: number, now: number): Countdown {
  const minutes = Math.floor((arrivalAt - now) / 60_000);
  if (minutes >= CLOCK_TIME_FROM_MINUTES) return { kind: 'at', time: clockTimeOf(arrivalAt) };
  return minutes < 1 ? { kind: 'arriving' } : { kind: 'in', minutes };
}

export type FirstTrainMark = 'label' | 'badge';

export interface TrainTime {
  countdown: Countdown;
  firstTrain: FirstTrainMark | null;
}

export function trainTime(train: { arrivalAt: number; isFirstRun: boolean }, now: number): TrainTime {
  const c = countdown(train.arrivalAt, now);
  if (!train.isFirstRun) return { countdown: c, firstTrain: null };
  return { countdown: c, firstTrain: c.kind === 'at' ? 'label' : 'badge' };
}

function clockTimeOf(epochMs: number): string {
  const minutes = kstMinutesOfDay(epochMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function trackPosition(arrivalAt: number, now: number, windowMs: number): number {
  const left = arrivalAt - now;
  return Math.min(1, Math.max(0, 1 - left / windowMs));
}
