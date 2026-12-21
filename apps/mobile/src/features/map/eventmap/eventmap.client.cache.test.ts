import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { placeDetailsQueryOptions } from './eventmap.client';
import detailsLive from '../__fixtures__/map-overlays-event-details-live.json';

const http = vi.hoisted(() => ({ body: undefined as unknown }));

vi.mock('../../../../../../packages/shared/src/api/client', () => ({
  getApiClient: () => ({
    get: async () => ({ data: { meta: { lang: 'ko' }, data: http.body } }),
  }),
}));

const ENDPOINT = '/map/overlays/event';
const SERVED_IDS = Object.keys(detailsLive.data.details).sort();

function newClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => {
  http.body = detailsLive.data;
});

describe('the place details query', () => {
  it.each([
    ['null', null],
    ['a string', 'details'],
    ['a list', []],
  ])('keeps the last good details when a later body is %s', async (_name, body) => {
    const client = newClient();
    const options = placeDetailsQueryOptions(ENDPOINT);
    await client.fetchQuery(options);
    http.body = body;

    await client.fetchQuery({ ...options, staleTime: 0 }).catch(() => undefined);

    expect(Object.keys(client.getQueryData(options.queryKey) ?? {}).sort()).toStrictEqual(SERVED_IDS);
    expect(client.getQueryState(options.queryKey)?.status).toBe('error');
  });

  it('has no details after an unreadable first body, so the hook applies its fallback', async () => {
    http.body = null;
    const client = newClient();
    const options = placeDetailsQueryOptions(ENDPOINT);

    await client.fetchQuery(options).catch(() => undefined);

    expect(client.getQueryState(options.queryKey)).toMatchObject({ status: 'error', data: undefined });
  });

  it('reads a closed festival as no details, a success', async () => {
    http.body = { details: {} };
    const client = newClient();
    const options = placeDetailsQueryOptions(ENDPOINT);

    await client.fetchQuery(options);

    expect(client.getQueryState(options.queryKey)).toMatchObject({ status: 'success', data: {} });
  });
});
