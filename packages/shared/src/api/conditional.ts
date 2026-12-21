import type { ConditionalResult } from './types';

export interface ConditionalSnapshot<T> {
  data: T;
  etag: string | null;
}

export function nextSnapshot<T>(
  previous: ConditionalSnapshot<T> | undefined,
  response: ConditionalResult<T>,
): ConditionalSnapshot<T> | undefined {
  if (response.notModified || response.data === null) return previous;
  return { data: response.data, etag: response.etag };
}
