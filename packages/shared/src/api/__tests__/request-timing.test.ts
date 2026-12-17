/**
 * Each call through the safe wrappers is timed once, however many attempts it
 * took, and timing never changes what the caller gets.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, create, type AxiosAdapter } from 'axios';
import { attachRetryInterceptor } from '../interceptors/retry';
import { setRequestObserver, type RequestTiming } from '../request-timing';
import { safeGet, safeGetConditional, safePost } from '../safe-request';

// The default client reads expo-constants; every call here passes its own.
vi.mock('../client', () => ({ getApiClient: () => null }));

type Reply = number | 'timeout' | 'offline';

function serverAnswering(replies: Reply[], ms: number) {
  const adapter: AxiosAdapter = async (config) => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    const reply = replies.shift() ?? 200;
    if (reply === 'timeout') throw new AxiosError('timeout', 'ECONNABORTED', config);
    if (reply === 'offline') throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    const response = { data: { meta: {}, data: 'ok' }, status: reply, statusText: '', headers: {}, config };
    if (config.validateStatus?.(reply) === false) throw new AxiosError('bad', 'ERR_BAD_RESPONSE', config, null, response);
    return response;
  };
  const client = create({ adapter });
  attachRetryInterceptor(client);
  return client;
}

async function settle<T>(request: Promise<T>): Promise<T> {
  await vi.runAllTimersAsync();
  return request;
}

const parse = (envelope: { data: unknown }) => envelope.data;
let timings: RequestTiming[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  timings = [];
  setRequestObserver((timing) => timings.push(timing));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('request timing', () => {
  it('reports a call once, by route, with the time it took', async () => {
    // Arrange
    const client = serverAnswering([200], 40);
    const startedAt = Date.now();

    // Act
    const result = await settle(safeGet('/building/27', parse, { client }));

    // Assert
    expect(result).toEqual({ ok: true, data: 'ok' });
    expect(timings).toEqual([{ route: '/building/:id', startedAt, ms: 40, outcome: '2xx', retryCount: 0 }]);
  });

  it('counts a retry inside the one call the caller waited for', async () => {
    // Arrange
    const client = serverAnswering([503, 200], 40);

    // Act
    await settle(safeGet('/app/config', parse, { client }));

    // Assert
    expect(timings).toHaveLength(1);
    expect(timings[0]).toMatchObject({ outcome: '2xx', retryCount: 1 });
    expect(timings[0].ms).toBeGreaterThanOrEqual(1_080);
  });

  it.each<[Reply[], Partial<RequestTiming>]>([
    [[404], { outcome: '4xx', retryCount: 0 }],
    [[500], { outcome: '5xx', retryCount: 0 }],
    [[503, 503], { outcome: '5xx', retryCount: 1 }],
    [['timeout', 'timeout'], { outcome: 'timeout', retryCount: 1 }],
    [['offline', 'offline'], { outcome: 'network', retryCount: 1 }],
  ])('names the failure of a GET answered %j', async (replies, expected) => {
    // Arrange
    const client = serverAnswering(replies, 10);

    // Act
    const result = await settle(safeGet('/games', parse, { client }));

    // Assert
    expect(result.ok).toBe(false);
    expect(timings).toEqual([expect.objectContaining(expected)]);
  });

  it('names a 304, a POST and a cancelled call too', async () => {
    // Arrange
    const client = serverAnswering([304, 200], 10);
    const controller = new AbortController();
    controller.abort();

    // Act
    await settle(safeGetConditional('/bus/stops', parse, { client }));
    await settle(safePost('/x', parse, { client }));
    await settle(safeGet('/games', parse, { client, signal: controller.signal }));

    // Assert
    expect(timings.map((timing) => timing.outcome)).toEqual(['3xx', '2xx', 'cancelled']);
  });
});
