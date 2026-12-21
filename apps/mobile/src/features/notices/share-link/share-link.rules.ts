export type SharedNoticeFailure = 'not_found' | 'unavailable';

const NOT_THERE_STATUSES: readonly unknown[] = [400, 404];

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
