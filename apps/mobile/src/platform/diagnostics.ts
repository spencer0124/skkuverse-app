import * as Application from 'expo-application';
import { createMMKV } from 'react-native-mmkv';
import type { z } from 'zod';
import { useLaunchStore } from '@skkuverse/shared';
import { jsStartedAt, track } from './analytics';
import { logBreadcrumb, logHandledError } from './crashlytics';
import { installMove } from './diagnostics-install-move';
import { slowRequests } from './diagnostics-requests';
import { systemReports } from './diagnostics-system';
import { MAX_NON_FATALS_PER_RUN, releaseDuring, sameRelease, withReleaseStart, withSentKey } from './diagnostics.rules';
import { releaseStartsSchema, sentKeysSchema } from './diagnostics.schema';
import type { DiagnosticReport, DiagnosticSource, ReleaseStart } from './diagnostics.types';
import type { ReleaseContext } from './ota';

const SOURCES: readonly DiagnosticSource[] = [systemReports, slowRequests, installMove];

const mmkv = createMMKV({ id: 'diagnostics' });
const RELEASES_KEY = 'releases';
const SENT_KEY = 'sent';

let nonFatalsLeft = MAX_NON_FATALS_PER_RUN;

/**
 * WHY: the release is recorded at once, so a bundle that dies before the first screen still owns its
 * exits; every source starts after the splash and `atLaunch` only reads, so diagnosing costs the launch
 * nothing.
 */
export function startDiagnostics(release: ReleaseContext): void {
  let releases: readonly ReleaseStart[] = [];
  guarded('release', () => {
    releases = recordReleaseStart(release);
  });
  for (const source of SOURCES) guarded(source.name, () => source.atLaunch?.());
  afterLaunch(() => {
    for (const source of SOURCES) guarded(source.name, () => run(source, releases));
  });
}

function run(source: DiagnosticSource, releases: readonly ReleaseStart[]): void {
  let reportsLeft = source.maxPerRun;
  const status = source.start({
    releaseDuring: (window) => releaseDuring(releases, window),
    emit: (build) =>
      guarded(source.name, () => {
        for (const report of build()) {
          if (report.dedupeKey !== undefined && stored(SENT_KEY, sentKeysSchema).includes(report.dedupeKey)) continue;
          if (reportsLeft === 0) return;
          reportsLeft -= 1;
          if (reportsLeft === 0) logBreadcrumb(`diagnostics/${source.name} reached its cap`);
          send(report);
        }
      }),
  });
  if (__DEV__) console.log(`[diagnostics] ${source.name}: ${status}`);
}

/** WHY: marked before it is sent, so a crash in between loses one report rather than counting it twice. */
function send({ dedupeKey, name, params, nonFatal }: DiagnosticReport): void {
  if (dedupeKey !== undefined) {
    mmkv.set(SENT_KEY, JSON.stringify(withSentKey(stored(SENT_KEY, sentKeysSchema), dedupeKey)));
  }
  track(name, params);
  if (!nonFatal || nonFatalsLeft === 0) return;
  nonFatalsLeft -= 1;
  logHandledError(nonFatal.label, nonFatal.error);
}

function recordReleaseStart(release: ReleaseContext): readonly ReleaseStart[] {
  const history = stored(RELEASES_KEY, releaseStartsSchema);
  const current = {
    startedAt: jsStartedAt,
    ...release,
    app_version: Application.nativeApplicationVersion ?? 'unknown',
  };
  if (sameRelease(history.at(-1), current)) return history;
  const next = withReleaseStart(history, current);
  mmkv.set(RELEASES_KEY, JSON.stringify(next));
  return next;
}

function stored<T>(key: string, schema: z.ZodType<T[]>): readonly T[] {
  const json = mmkv.getString(key);
  if (json === undefined) return [];
  try {
    return schema.parse(JSON.parse(json));
  } catch {
    return [];
  }
}

/** WHY: a timeout past the splash, so the effect that lifts it logs `app_ready` first. */
function afterLaunch(start: () => void): void {
  if (!useLaunchStore.getState().splashUp) {
    setTimeout(start, 0);
    return;
  }
  const unsubscribe = useLaunchStore.subscribe(({ splashUp }) => {
    if (splashUp) return;
    unsubscribe();
    setTimeout(start, 0);
  });
}

function guarded(label: string, action: () => void): void {
  try {
    action();
  } catch (error) {
    logHandledError(`diagnostics/${label}`, error);
  }
}
