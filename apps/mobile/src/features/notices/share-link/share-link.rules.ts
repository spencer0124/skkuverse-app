export type SharedNoticeFailure = 'not_found' | 'unavailable';

const MALFORMED_CODE_STATUS = 400;
const UNKNOWN_CODE_STATUS = 404;
const DEAD_LINK_STATUSES: readonly unknown[] = [MALFORMED_CODE_STATUS, UNKNOWN_CODE_STATUS];

export function decideSharedNoticeFailure(error: unknown): SharedNoticeFailure {
  const isDeadLink =
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'server' &&
    'statusCode' in error &&
    DEAD_LINK_STATUSES.includes(error.statusCode);
  return isDeadLink ? 'not_found' : 'unavailable';
}
