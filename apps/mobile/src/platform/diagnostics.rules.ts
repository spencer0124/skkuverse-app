import type { ReleaseAttribution, ReleaseStart, TimeWindow } from './diagnostics.types';

export const MAX_RELEASE_STARTS = 20;
export const MAX_SENT_KEYS = 100;

/** EVIDENCE: Crashlytics keeps the newest 8 non-fatals of a session, so a run's reports leave room for real errors. */
export const MAX_NON_FATALS_PER_RUN = 3;

const FIELDS = ['ota_id', 'app_channel', 'app_version'] as const;

export const sameRelease = (last: ReleaseStart | undefined, current: ReleaseStart) =>
  last !== undefined && FIELDS.every((field) => last[field] === current[field]);

export function withReleaseStart(history: readonly ReleaseStart[], current: ReleaseStart): readonly ReleaseStart[] {
  return [...history, current].slice(-MAX_RELEASE_STARTS);
}

/** WHY: a report covers up to a day, so it can span an update. */
export function releaseDuring(history: readonly ReleaseStart[], window: TimeWindow): ReleaseAttribution {
  const first = history.findLastIndex((release) => release.startedAt <= window.from);
  const running = first === -1 ? [] : history.slice(first).filter((release) => release.startedAt <= window.to);
  const shared = (field: (typeof FIELDS)[number]) => {
    const values = new Set(running.map((release) => release[field]));
    const [value = 'unknown'] = values;
    return values.size > 1 ? 'mixed' : value;
  };
  return { ota_id: shared('ota_id'), app_channel: shared('app_channel'), app_version: shared('app_version') };
}

export function withSentKey(sentKeys: readonly string[], key: string): readonly string[] {
  return [...sentKeys, key].slice(-MAX_SENT_KEYS);
}
