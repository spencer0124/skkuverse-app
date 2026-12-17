import type { TrackingStatus } from './analytics.types';

/** QUIRK(meta-audience-network): from iOS 17 its SDK reads the OS answer itself and ignores the flag. */
const META_READS_OS_ANSWER_FROM_IOS = 17;

/** WHY: an unreadable version means no flag, since a version below 17 is the only case the flag changes. */
export function needsMetaTrackingFlag(os: string, osVersion: string | number, status: TrackingStatus): boolean {
  return os === 'ios' && status === 'granted' && Number.parseInt(String(osVersion), 10) < META_READS_OS_ANSWER_FROM_IOS;
}
