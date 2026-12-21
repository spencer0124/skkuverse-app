import {
  diagnosticPayloadSchema,
  framesSchema,
  metricPayloadSchema,
  type CallStackFrame,
  type HangDiagnostic,
  type MetricPayload,
} from './diagnostics-system.schema';
import type { AppImage, ExitParams, SystemReport } from './diagnostics-system.types';
import type { DiagnosticReport, ReleaseAttribution, TimeWindow } from './diagnostics.types';

export const INNER_FRAMES = 12;
export const MAX_FRAMES = 50;

interface Environment {
  appImages: () => readonly AppImage[];
  releaseDuring: (window: TimeWindow) => ReleaseAttribution;
}

export function systemReportsFrom(report: SystemReport, environment: Environment): DiagnosticReport[] {
  switch (report.kind) {
    case 'MXMetricPayload':
      return [exitReport(report, metricPayloadSchema.parse(JSON.parse(report.json)), environment)];
    case 'MXDiagnosticPayload': {
      const { hangDiagnostics } = diagnosticPayloadSchema.parse(JSON.parse(report.json));
      return hangDiagnostics.flatMap((hang) => hangReport(report, hang, environment) ?? []);
    }
    default:
      return [];
  }
}

function exitReport(window: SystemReport, payload: MetricPayload, { releaseDuring }: Environment): DiagnosticReport {
  const exits = payload.applicationExitMetrics;
  return {
    name: 'exit_report',
    dedupeKey: `exit:${window.from}:${window.to}:${exits ? 'counts' : 'none'}`,
    params: {
      ...releaseDuring(window),
      window_start: window.from,
      window_ms: window.to - window.from,
      ...(exits && exitCounts(exits)),
      peak_memory_mb: megabytes(payload.memoryMetrics?.peakMemoryUsage),
      suspended_memory_mb: megabytes(payload.memoryMetrics?.averageSuspendedMemory?.averageValue),
    },
  };
}

function exitCounts({
  backgroundExitData,
  foregroundExitData,
}: NonNullable<MetricPayload['applicationExitMetrics']>): Partial<ExitParams> {
  const background = countsOf(backgroundExitData);
  const foreground = countsOf(foregroundExitData);
  return {
    bg_normal: background.take('cumulativeNormalAppExitCount'),
    bg_memory_pressure: background.take('cumulativeMemoryPressureExitCount'),
    bg_memory_limit: background.take('cumulativeMemoryResourceLimitExitCount'),
    bg_cpu_limit: background.take('cumulativeCPUResourceLimitExitCount'),
    bg_watchdog: background.take('cumulativeAppWatchdogExitCount'),
    bg_locked_file: background.take('cumulativeSuspendedWithLockedFileExitCount'),
    bg_task_timeout: background.take('cumulativeBackgroundTaskAssertionTimeoutExitCount'),
    bg_completion_timeout: background.take(
      'cumulativeBackgroundURLSessionCompletionTimeoutExitCount',
      'cumulativeBackgroundFetchCompletionTimeoutExitCount',
    ),
    bg_crash: background.take(...CRASH_COUNTS),
    bg_other: background.rest(),
    fg_normal: foreground.take('cumulativeNormalAppExitCount'),
    fg_memory_limit: foreground.take('cumulativeMemoryResourceLimitExitCount'),
    fg_watchdog: foreground.take('cumulativeAppWatchdogExitCount'),
    fg_crash: foreground.take(...CRASH_COUNTS),
    fg_other: foreground.rest(),
  };
}

const CRASH_COUNTS = [
  'cumulativeBadAccessExitCount',
  'cumulativeAbnormalExitCount',
  'cumulativeIllegalInstructionExitCount',
] as const;

function countsOf(exitData: Readonly<Record<string, number>>) {
  const left = new Map(Object.entries(exitData));
  const sum = (counts: Iterable<number>) => [...counts].reduce((total, count) => total + count, 0);
  return {
    take: (...keys: readonly string[]) => {
      const taken = sum(keys.map((key) => left.get(key) ?? 0));
      keys.forEach((key) => left.delete(key));
      return taken;
    },
    rest: () => sum(left.values()),
  };
}

type FrameOrigin = 'app' | 'system' | 'unknown';

interface StackFrame {
  image: string;
  uuid: string;
  offset: number;
  origin: FrameOrigin;
}

function hangReport(
  window: SystemReport,
  { callStackTree, diagnosticMetaData }: HangDiagnostic,
  { appImages, releaseDuring }: Environment,
): DiagnosticReport | null {
  const ms = milliseconds(diagnosticMetaData.hangDuration);
  const { callStacks } = callStackTree;
  const mainThread = callStacks.find((stack) => stack.threadAttributed) ?? callStacks[0];
  if (ms === undefined || !mainThread) return null;

  const images = appImages();
  const frames = heaviestPath(mainThread.callStackRootFrames).map((frame) => toStackFrame(frame, images));
  const appFrames = frames.filter((frame) => frame.origin === 'app');
  const frame = addressOf(appFrames[0] ?? frames[0]);
  const stackId = fingerprint((appFrames.length > 0 ? appFrames : frames).map(addressOf).join());
  const release = releaseDuring(window);
  return {
    name: 'hang_report',
    dedupeKey: `hang:${window.from}:${window.to}:${stackId}:${ms}`,
    params: { ...release, ms, stack_id: stackId, frame },
    nonFatal: {
      label: `hang ${frame}`,
      error: hangError(
        `Main thread hung for ${ms} ms (stack_id ${stackId}, ota_id ${release.ota_id}, app_version ${release.app_version}, app_channel ${release.app_channel})`,
        frames,
      ),
    },
  };
}

function heaviestPath(rootFrames: readonly CallStackFrame[]): CallStackFrame[] {
  const path: CallStackFrame[] = [];
  let callees = rootFrames;
  while (callees.length > 0) {
    const heaviest = heaviestOf(callees);
    path.push(heaviest);
    callees = framesSchema.parse(heaviest.subFrames);
    if (callees.length > 0 && ownSamples(heaviest, callees) > heaviestOf(callees).sampleCount) break;
  }
  return path.reverse();
}

const heaviestOf = (frames: readonly CallStackFrame[]) =>
  frames.reduce((best, frame) => (frame.sampleCount > best.sampleCount ? frame : best));

const ownSamples = (frame: CallStackFrame, callees: readonly CallStackFrame[]) =>
  frame.sampleCount - callees.reduce((total, callee) => total + callee.sampleCount, 0);

function toStackFrame(frame: CallStackFrame, images: readonly AppImage[]): StackFrame {
  const uuid = frame.binaryUUID.toUpperCase();
  const own = images.find((image) => image.uuid.toUpperCase() === uuid || image.name === frame.binaryName);
  return {
    image: own?.name ?? frame.binaryName ?? 'unknown',
    uuid,
    offset: frame.offsetIntoBinaryTextSegment,
    origin: own ? 'app' : frame.binaryName === null ? 'unknown' : 'system',
  };
}

const addressOf = (frame: StackFrame | undefined) =>
  frame ? `${frame.image}+0x${frame.offset.toString(16)}` : 'unknown';

/** the SDK reads frames from a V8-style `stack`, so the UUID goes where a file name does. */
function hangError(message: string, frames: readonly StackFrame[]): Error {
  const error = new Error(message);
  const lines = frames
    .filter((frame, depth) => depth < INNER_FRAMES || frame.origin !== 'system')
    .slice(0, MAX_FRAMES)
    .map((frame) => `    at ${addressOf(frame)} (${frame.uuid}:${frame.offset}:1)`);
  error.stack = [`Error: ${message}`, ...lines].join('\n');
  return error;
}

function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

const MEGABYTES_PER_UNIT: Readonly<Record<string, number>> = { kb: 1e-3, mb: 1, gb: 1e3 };
const MS_PER_UNIT: Readonly<Record<string, number>> = { ms: 1, sec: 1e3, secs: 1e3, s: 1e3 };

const megabytes = (text: string | null | undefined) => rounded(text, MEGABYTES_PER_UNIT);
const milliseconds = (text: string) => rounded(text, MS_PER_UNIT);

function rounded(text: string | null | undefined, factorByUnit: Readonly<Record<string, number>>): number | undefined {
  const [, amount = '', unit = ''] = /^([\d.,]+)\s*([a-z]+)/i.exec(text ?? '') ?? [];
  const factor = factorByUnit[unit.toLowerCase()];
  return factor === undefined ? undefined : Math.round(Number(amount.replaceAll(',', '')) * factor);
}
