import type { TrackingStatus } from './analytics.types';

const META_READS_OS_ANSWER_FROM_IOS = 17;

export function needsMetaTrackingFlag(os: string, osVersion: string | number, status: TrackingStatus): boolean {
  return os === 'ios' && status === 'granted' && Number.parseInt(String(osVersion), 10) < META_READS_OS_ANSWER_FROM_IOS;
}
