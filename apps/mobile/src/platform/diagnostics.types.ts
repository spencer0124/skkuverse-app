import type { EventMap } from './analytics.types';
import type { ReleaseContext } from './ota';

export interface TimeWindow {
  from: number;
  to: number;
}

export type ReleaseAttribution = { [K in keyof ReleaseContext | 'app_version']: string };

export type ReleaseStart = ReleaseAttribution & { startedAt: number };

export type DiagnosticEventName = 'exit_report' | 'hang_report' | 'slow_request' | 'install_moved';

export type DiagnosticReport = {
  [K in DiagnosticEventName]: {
    name: K;
    params: EventMap[K];
    dedupeKey?: string;
    nonFatal?: { label: string; error: Error };
  };
}[DiagnosticEventName];

export interface DiagnosticContext {
  emit(build: () => readonly DiagnosticReport[]): void;
  releaseDuring(window: TimeWindow): ReleaseAttribution;
}

export interface DiagnosticSource {
  name: string;
  maxPerRun: number;
  atLaunch?(): void;
  start(context: DiagnosticContext): 'started' | 'unavailable';
}
