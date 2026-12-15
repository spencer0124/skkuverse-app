export type SharedNoticeFailure = 'not_found' | 'unavailable';

const NOT_THERE_STATUSES: readonly unknown[] = [400, 404];

// WHY: a malformed code is as dead as an unknown one, so both read as not found; anything else
// may open on another try.
export function decideSharedNoticeFailure(error: unknown): SharedNoticeFailure {
  const isNotThere =
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'server' &&
    'statusCode' in error &&
    NOT_THERE_STATUSES.includes(error.statusCode);
  return isNotThere ? 'not_found' : 'unavailable';
}
