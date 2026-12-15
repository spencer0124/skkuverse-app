import { describe, expect, it } from 'vitest';
import { Failure } from '@skkuverse/shared';
import { decideSharedNoticeFailure } from './share-link.rules';

describe('decideSharedNoticeFailure', () => {
  it.each([
    ['an unknown or deleted code', Failure.server(404, 'notice not found', 'NOT_FOUND')],
    ['a malformed code', Failure.server(400, 'code must be 8 characters', 'INVALID_PARAMS')],
  ])('reads %s as a notice that is not there', (_case, failure) => {
    // Act / Assert
    expect(decideSharedNoticeFailure(failure)).toBe('not_found');
  });

  it.each([
    ['no connection', Failure.network('Network error: Network Error')],
    ['a server error', Failure.server(500, 'Server error')],
    ['a 401', Failure.server(401, 'unauthorized', 'UNAUTHORIZED')],
    ['the rate limit', Failure.server(429, 'too many requests', 'RATE_LIMIT')],
    ['a body that fails its parse', Failure.parse('Parse error: ZodError')],
    ['something thrown that is not a failure', new Error('boom')],
    ['nothing at all', undefined],
  ])('reads %s as a notice that could not be opened right now', (_case, failure) => {
    // Act / Assert
    expect(decideSharedNoticeFailure(failure)).toBe('unavailable');
  });
});
