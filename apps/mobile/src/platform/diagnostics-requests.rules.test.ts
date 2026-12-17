/**
 * Which API calls are worth a `slow_request`: the ones at or past the threshold
 * that the app was in front for, whole. A call that was suspended with the app
 * looks slow and is not.
 */
import { describe, expect, it } from 'vitest';
import type { RequestTiming } from '@skkuverse/shared';
import { nextInFrontSince, SLOW_REQUEST_MS, slowRequestReport, type InFrontSince } from './diagnostics-requests.rules';

const call = (overrides: Partial<RequestTiming> = {}): RequestTiming => ({
  route: '/v2/notices/:id/:id',
  startedAt: 10_000,
  ms: SLOW_REQUEST_MS,
  outcome: '2xx',
  retryCount: 1,
  ...overrides,
});

describe('slowRequestReport', () => {
  it.each([
    [SLOW_REQUEST_MS - 1, false],
    [SLOW_REQUEST_MS, true],
    [SLOW_REQUEST_MS + 1, true],
  ])('reports a call of %i ms: %s', (ms, isReported) => {
    // Act
    const report = slowRequestReport(call({ ms }), 0);

    // Assert
    expect(report !== null).toBe(isReported);
  });

  it('sends the route template, the time, how it ended and the retries', () => {
    // Act
    const report = slowRequestReport(call({ outcome: 'timeout', ms: 12_500 }), 0);

    // Assert
    expect(report).toEqual({
      name: 'slow_request',
      params: { route: '/v2/notices/:id/:id', ms: 12_500, outcome: 'timeout', retries: 1 },
    });
  });

  it.each<[string, Partial<RequestTiming>, InFrontSince]>([
    ['the caller cancelled', { outcome: 'cancelled' }, 0],
    ['that ends while the app is in the background', {}, 'background'],
    ['that began before the app came back', {}, 10_001],
  ])('reports nothing for a call %s', (_case, overrides, inFrontSince) => {
    // Act
    const report = slowRequestReport(call(overrides), inFrontSince);

    // Assert
    expect(report).toBeNull();
  });
});

describe('nextInFrontSince', () => {
  it.each<[string, InFrontSince, string, InFrontSince]>([
    ['leaving clears it', 500, 'background', 'background'],
    ['coming back starts it', 'background', 'active', 1_000],
    ['a control-centre swipe keeps it', 500, 'inactive', 500],
    ['the end of that swipe keeps it', 500, 'active', 500],
    ['passing through inactive on the way back does not start it', 'background', 'inactive', 'background'],
  ])('%s', (_case, inFrontSince, state, expected) => {
    // Act
    const next = nextInFrontSince(inFrontSince, state, 1_000);

    // Assert
    expect(next).toBe(expected);
  });
});
