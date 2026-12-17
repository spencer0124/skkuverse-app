/**
 * What a MetricKit payload becomes: exit counts and memory in one event a day,
 * and a hang as an event plus a stack `atos` can read.
 */
import { describe, expect, it } from 'vitest';
import fixtures from './__fixtures__/metrickit.json';
import { MAX_FRAMES, systemReportsFrom } from './diagnostics-system.rules';
import type { DiagnosticReport, ReleaseAttribution } from './diagnostics.types';

const RELEASE: ReleaseAttribution = { ota_id: 'bundle-a', app_channel: 'production', app_version: '3.6.3' };
const APP_UUID = '0F0F0F0F-1111-3222-8333-444444444444';
const WINDOW = { from: 1_797_000_000_000, to: 1_797_086_340_000 };

function read(kind: string, payload: unknown, appUuid = APP_UUID): DiagnosticReport[] {
  return systemReportsFrom(
    { kind, ...WINDOW, json: JSON.stringify(payload) },
    { appImages: () => [{ name: 'app', uuid: appUuid }], releaseDuring: () => RELEASE },
  );
}

const dailyParams = (payload: unknown) => read('MXMetricPayload', payload)[0].params;
const stackOf = (report: DiagnosticReport) => report.nonFatal?.error.stack?.split('\n').slice(1) ?? [];

describe('a daily metric payload', () => {
  it('becomes one exit report with every count, the ones the system left out as 0', () => {
    // Act
    const reports = read('MXMetricPayload', fixtures.daily);

    // Assert
    expect(reports).toHaveLength(1);
    expect(reports[0].name).toBe('exit_report');
    expect(reports[0].params).toEqual({
      ...RELEASE,
      window_start: WINDOW.from,
      window_ms: 86_340_000,
      bg_normal: 2,
      bg_memory_pressure: 3,
      bg_memory_limit: 0,
      bg_cpu_limit: 0,
      bg_watchdog: 0,
      bg_locked_file: 1,
      bg_task_timeout: 0,
      bg_completion_timeout: 0,
      bg_crash: 0,
      bg_other: 0,
      fg_normal: 1,
      fg_memory_limit: 0,
      fg_watchdog: 0,
      fg_crash: 0,
      fg_other: 0,
      peak_memory_mb: 412,
      suspended_memory_mb: 98,
    });
  });

  it('still counts as a day when nothing ended the app', () => {
    // Act
    const params = dailyParams(fixtures.quietDay);

    // Assert
    expect(params).toMatchObject({ bg_normal: 0, bg_memory_pressure: 0, fg_normal: 0 });
  });

  it('sends no counts for a payload with no exit section, rather than zeros', () => {
    // Act
    const params = dailyParams({ memoryMetrics: fixtures.daily.memoryMetrics });

    // Assert
    expect(params).toMatchObject({ window_start: WINDOW.from, peak_memory_mb: 412 });
    expect(params).not.toHaveProperty('bg_normal');
  });

  it('adds up the crash causes and the completion timeouts, and keeps an unnamed cause visible', () => {
    // Act
    const params = dailyParams({
      applicationExitMetrics: {
        backgroundExitData: {
          cumulativeBadAccessExitCount: 1,
          cumulativeAbnormalExitCount: 2,
          cumulativeIllegalInstructionExitCount: 4,
          cumulativeBackgroundURLSessionCompletionTimeoutExitCount: 8,
          cumulativeBackgroundFetchCompletionTimeoutExitCount: 16,
          cumulativeSomethingNewExitCount: 32,
        },
        foregroundExitData: {},
      },
    });

    // Assert
    expect(params).toMatchObject({ bg_crash: 7, bg_completion_timeout: 24, bg_other: 32 });
  });

  it.each([
    ['412336 kB', 412],
    ['412,336 kB', 412],
    ['1.5 GB', 1500],
    ['96 MB', 96],
    ['96 pages', undefined],
  ])('reads a memory of %s', (peakMemoryUsage, expected) => {
    // Act
    const params = dailyParams({ memoryMetrics: { peakMemoryUsage } });

    // Assert
    expect(params).toMatchObject({ peak_memory_mb: expected });
  });
});

describe('a hang', () => {
  it('names the innermost app frame on the heaviest path', () => {
    // Act
    const [report] = read('MXDiagnosticPayload', fixtures.hang);

    // Assert
    expect(report.name).toBe('hang_report');
    expect(report.params).toMatchObject({ ...RELEASE, ms: 2345, frame: 'app+0x1234' });
    expect(stackOf(report)).toEqual([
      '    at unknown+0x33ee5b (FDCBB917-BA80-3ADC-BD0A-7D0BCE002CED:3403355:1)',
      `    at app+0x1234 (${APP_UUID}:4660:1)`,
      '    at dyld+0x14343 (199941A5-95EE-3054-8E54-AE6387A9FA9A:82755:1)',
    ]);
  });

  it('ends the stack at a frame that spent the hang in itself rather than in a callee', () => {
    // Arrange
    const leaf = (offset: number, sampleCount: number) => ({ ...frame({ binaryUUID: 'LIB', binaryName: 'UIKitCore', offset }), sampleCount });
    const root = { ...frame({ binaryUUID: APP_UUID, offset: 0x10 }), sampleCount: 100, subFrames: [leaf(1, 10), leaf(2, 5)] };

    // Act
    const [report] = read(
      'MXDiagnosticPayload',
      hangOf([], { callStacks: [{ threadAttributed: true, callStackRootFrames: [root] }] }),
    );

    // Assert
    expect(report.params).toMatchObject({ frame: 'app+0x10' });
    expect(stackOf(report)).toEqual([`    at app+0x10 (${APP_UUID}:16:1)`]);
  });

  it('says which release hung in the Crashlytics message', () => {
    // Act
    const [report] = read('MXDiagnosticPayload', fixtures.hang);

    // Assert
    expect(report.nonFatal?.error.message).toContain('2345 ms');
    expect(report.nonFatal?.error.message).toContain('ota_id bundle-a');
    expect(report.nonFatal?.label).toBe('hang app+0x1234');
  });

  it('reads the hang Xcode simulates', () => {
    // Act
    const [report] = read('MXDiagnosticPayload', fixtures.simulatedHang);

    // Assert
    expect(report.params).toMatchObject({ ms: 20_000, frame: 'testBinaryName+0x7b' });
  });

  it('knows an app frame by its UUID when the system leaves the name out', () => {
    // Act
    const [report] = read('MXDiagnosticPayload', hangOf([frame({ binaryUUID: APP_UUID.toLowerCase(), offset: 0xabc })]));

    // Assert
    expect(report.params).toMatchObject({ frame: 'app+0xabc' });
  });

  it('gives one stack one id, and another stack another', () => {
    // Arrange
    const stackId = (offset: number, leaf: string) => {
      const [report] = read(
        'MXDiagnosticPayload',
        hangOf([frame({ binaryUUID: APP_UUID, offset }), frame({ binaryUUID: leaf, binaryName: 'libsystem_kernel.dylib', offset: 7 })]),
      );
      return report.name === 'hang_report' ? report.params.stack_id : null;
    };

    // Act
    const [same, sameFromAnotherWait, other] = [stackId(1, 'A'), stackId(1, 'B'), stackId(2, 'A')];

    // Assert
    expect(sameFromAnotherWait).toBe(same);
    expect(other).not.toBe(same);
  });

  it('cuts an oversized stack to its innermost frames and the app frames beyond them', () => {
    // Arrange
    const depth = 2_000;
    const stack = Array.from({ length: depth }, (_, fromRoot) =>
      fromRoot % 100 === 0
        ? frame({ binaryUUID: APP_UUID, offset: fromRoot })
        : frame({ binaryUUID: 'SYSTEM', binaryName: 'UIKitCore', offset: fromRoot }),
    );

    // Act
    const [report] = read('MXDiagnosticPayload', hangOf(stack));

    // Assert
    const lines = stackOf(report);
    expect(lines[0]).toBe(`    at UIKitCore+0x${(depth - 1).toString(16)} (SYSTEM:${depth - 1}:1)`);
    expect(lines.filter((line) => line.includes(APP_UUID))).toHaveLength(20);
    expect(lines.length).toBeLessThanOrEqual(MAX_FRAMES);
    expect(report.params).toMatchObject({ frame: `app+0x${(1_900).toString(16)}` });
  });

  it('keeps at most MAX_FRAMES of a stack that is all app frames', () => {
    // Arrange
    const stack = Array.from({ length: 500 }, (_, offset) => frame({ binaryUUID: APP_UUID, offset }));

    // Act
    const [report] = read('MXDiagnosticPayload', hangOf(stack));

    // Assert
    expect(stackOf(report)).toHaveLength(MAX_FRAMES);
  });
});

describe('a payload this build has no use for', () => {
  it.each([
    ['a kind it does not know', 'MetricReport', {}],
    ['diagnostics with no hang', 'MXDiagnosticPayload', { crashDiagnostics: [{}] }],
    ['a hang with no stack', 'MXDiagnosticPayload', hangOf([], { callStacks: [] })],
    ['a hang with no duration', 'MXDiagnosticPayload', hangOf([frame({ binaryUUID: 'A', offset: 1 })], undefined, 'soon')],
  ])('sends nothing for %s', (_case, kind, payload) => {
    // Act
    const reports = read(kind, payload);

    // Assert
    expect(reports).toEqual([]);
  });
});

interface FrameInput {
  binaryUUID: string;
  offset: number;
  binaryName?: string;
}

const frame = ({ offset, ...rest }: FrameInput) => ({
  ...rest,
  offsetIntoBinaryTextSegment: offset,
  address: offset,
  sampleCount: 20,
});

function hangOf(outermostFirst: ReturnType<typeof frame>[], callStackTree?: unknown, hangDuration = '900 ms') {
  const root = outermostFirst.reduceRight<object[]>((subFrames, outer) => [{ ...outer, subFrames }], []);
  return {
    hangDiagnostics: [
      {
        callStackTree: callStackTree ?? { callStacks: [{ threadAttributed: true, callStackRootFrames: root }] },
        diagnosticMetaData: { hangDuration },
      },
    ],
  };
}
