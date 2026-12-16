import type { EventMap } from './analytics.types';
import type { ReleaseContext } from './ota';

export interface TimeWindow {
  from: number;
  to: number;
}

export type ReleaseAttribution = { [K in keyof ReleaseContext | 'app_version']: string };

export type ReleaseStart = ReleaseAttribution & { startedAt: number };

export type DiagnosticEventName = 'exit_report' | 'hang_report' | 'slow_request';

/** WHY: `nonFatal` carries what GA4's 100-character values cannot hold. */
export type DiagnosticReport = {
  [K in DiagnosticEventName]: {
    name: K;
    params: EventMap[K];
    dedupeKey?: string;
    nonFatal?: { label: string; error: Error };
  };
}[DiagnosticEventName];

export interface DiagnosticContext {
  /** WHY: a builder, not a list, so a report that cannot be read fails inside the shared guard. */
  emit(build: () => readonly DiagnosticReport[]): void;
  releaseDuring(window: TimeWindow): ReleaseAttribution;
}

/** SEE: docs/explanation/diagnostics.md ("Adding a source") */
export interface DiagnosticSource {
  name: string;
  maxPerRun: number;
  start(context: DiagnosticContext): 'started' | 'unavailable';
}
