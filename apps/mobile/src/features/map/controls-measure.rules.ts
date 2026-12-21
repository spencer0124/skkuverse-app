import type { TopChromeName } from './sheet-stack.constants';

export interface MeasuredControls {
  chrome: TopChromeName;
  height: number;
}

export interface SettledControls {
  settled: boolean;
  height: number;
}

export function settledControls(chrome: TopChromeName, measured: MeasuredControls | null): SettledControls {
  const settled = chrome === 'none' || measured?.chrome === chrome;
  return { settled, height: settled ? (measured?.height ?? 0) : 0 };
}
