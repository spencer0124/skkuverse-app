import { ApiEndpoints, cachedQueryOptions, parseOrThrow, safeGet } from '@skkuverse/shared';
import { gameEntrySchema, gameIndexSchema } from './games.schema';

const REGISTRY_STALE_TIME = 5 * 60 * 1000;

export async function fetchGameIndex(): Promise<unknown> {
  const result = await safeGet(ApiEndpoints.games(), (envelope) => envelope.data);
  if (!result.ok) throw new Error('Game index request failed', { cause: result.failure });
  return result.data;
}

export async function fetchGameDetail(gameId: string): Promise<unknown> {
  const result = await safeGet(ApiEndpoints.gameDetail(gameId), (envelope) => envelope.data);
  if (!result.ok) throw new Error(`Game ${gameId} request failed`, { cause: result.failure });
  return result.data;
}

export function gameIndexQueryOptions() {
  return cachedQueryOptions({
    queryKey: ['games', 'index'],
    cacheKey: 'games:index:v1',
    fetch: fetchGameIndex,
    parse: (raw) => parseOrThrow(gameIndexSchema, raw, 'GET /games').games,
    staleTime: REGISTRY_STALE_TIME,
  });
}

export function gameDetailQueryOptions(gameId: string) {
  return cachedQueryOptions({
    queryKey: ['games', 'detail', gameId],
    cacheKey: `games:detail:v1:${gameId}`,
    fetch: () => fetchGameDetail(gameId),
    parse: (raw) => parseOrThrow(gameEntrySchema, raw, `GET /games/${gameId}`),
    staleTime: REGISTRY_STALE_TIME,
  });
}
