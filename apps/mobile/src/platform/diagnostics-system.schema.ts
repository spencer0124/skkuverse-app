import { z } from 'zod';
import { tolerantArray } from '@skkuverse/shared';

/** QUIRK(ios): a count of zero is left out of the JSON, so a missing count inside an exit object is 0. */
const exitCountsSchema = z.record(z.string(), z.number()).catch({});

export const metricPayloadSchema = z.object({
  applicationExitMetrics: z
    .object({ backgroundExitData: exitCountsSchema, foregroundExitData: exitCountsSchema })
    .nullable()
    .catch(null),
  memoryMetrics: z
    .object({
      peakMemoryUsage: z.string().nullable().catch(null),
      averageSuspendedMemory: z.object({ averageValue: z.string() }).nullable().catch(null),
    })
    .nullable()
    .catch(null),
});

/** WHY: `subFrames` stays unread, so a stack hundreds of frames deep is walked in a loop, never recursed into. */
export const frameSchema = z.object({
  binaryUUID: z.string(),
  offsetIntoBinaryTextSegment: z.number(),
  binaryName: z.string().nullable().catch(null),
  sampleCount: z.number().catch(1),
  subFrames: z.unknown().optional(),
});

export const framesSchema = tolerantArray(frameSchema, 'diagnostics.frames').catch([]);

export const diagnosticPayloadSchema = z.object({
  hangDiagnostics: tolerantArray(
    z.object({
      callStackTree: z.object({
        callStacks: tolerantArray(
          z.object({ threadAttributed: z.boolean().catch(false), callStackRootFrames: framesSchema }),
          'diagnostics.callStacks',
        ),
      }),
      diagnosticMetaData: z.object({ hangDuration: z.string() }),
    }),
    'diagnostics.hangs',
  ).catch([]),
});

export type CallStackFrame = z.infer<typeof frameSchema>;
export type HangDiagnostic = z.infer<typeof diagnosticPayloadSchema>['hangDiagnostics'][number];
export type MetricPayload = z.infer<typeof metricPayloadSchema>;
