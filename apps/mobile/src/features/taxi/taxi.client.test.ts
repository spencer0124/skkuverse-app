import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { taxiPlacesQueryOptions } from './taxi.client';

const http = vi.hoisted(() => ({ body: undefined as unknown, down: false, requested: [] as string[] }));

vi.mock('../../../../../packages/shared/src/api/client', () => ({
  getApiClient: () => ({
    get: async (path: string) => {
      http.requested.push(path);
      if (http.down) throw Object.assign(new Error('Network Error'), { isAxiosError: true });
      return { data: { meta: {}, data: http.body } };
    },
  }),
}));

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

beforeEach(() => {
  http.body = undefined;
  http.down = false;
  http.requested.length = 0;
});

describe('taxiPlacesQueryOptions', () => {
  it('reads the served places from /taxi-pool/places', async () => {
    http.body = { places: [{ id: 'hssc', label: '인사캠' }] };
    expect(await client().fetchQuery(taxiPlacesQueryOptions())).toEqual([{ id: 'hssc', label: '인사캠' }]);
    expect(http.requested).toEqual(['/taxi-pool/places']);
  });

  it('keeps the list fresh no longer than the server’s max-age of 300 s', () => {
    expect(taxiPlacesQueryOptions().staleTime).toBeLessThanOrEqual(300_000);
  });

  it('fails when the server is unreachable, with no list of its own to fall back on', async () => {
    http.down = true;
    await expect(client().fetchQuery(taxiPlacesQueryOptions())).rejects.toBeDefined();
  });

  it('fails on an answer that is not a place list', async () => {
    http.body = { unexpected: true };
    await expect(client().fetchQuery(taxiPlacesQueryOptions())).rejects.toBeDefined();
  });
});
