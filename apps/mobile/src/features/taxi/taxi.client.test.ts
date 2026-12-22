import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { taxiSpotsQueryOptions } from './taxi.client';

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

describe('taxiSpotsQueryOptions', () => {
  it('reads the served spots', async () => {
    http.body = { departureSpots: [{ id: 'gate', label: '정문', campus: 'hssc' }] };
    expect(await client().fetchQuery(taxiSpotsQueryOptions())).toEqual([{ id: 'gate', label: '정문', campus: 'hssc' }]);
    expect(http.requested).toHaveLength(1);
  });

  it('fails when the server is unreachable, with no list of its own to fall back on', async () => {
    http.down = true;
    await expect(client().fetchQuery(taxiSpotsQueryOptions())).rejects.toBeDefined();
  });

  it('fails on an answer that is not a spot list', async () => {
    http.body = { unexpected: true };
    await expect(client().fetchQuery(taxiSpotsQueryOptions())).rejects.toBeDefined();
  });
});
