import type { TimeWindow } from './diagnostics.types';

/** WHY: the kind is the system's own class name, so a successor API arrives as a new value, not a new shape. */
export interface SystemReport extends TimeWindow {
  kind: string;
  json: string;
}

export interface AppImage {
  name: string;
  uuid: string;
}

/** WHY: a count is undefined, and so not sent, when the day's report had no exit section at all. */
export type ExitParams = {
  window_start: number;
  window_ms: number;
  bg_normal?: number;
  bg_memory_pressure?: number;
  bg_memory_limit?: number;
  bg_cpu_limit?: number;
  bg_watchdog?: number;
  bg_locked_file?: number;
  bg_task_timeout?: number;
  bg_completion_timeout?: number;
  bg_crash?: number;
  bg_other?: number;
  fg_normal?: number;
  fg_memory_limit?: number;
  fg_watchdog?: number;
  fg_crash?: number;
  fg_other?: number;
  peak_memory_mb?: number;
  suspended_memory_mb?: number;
};
