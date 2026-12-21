import { queryOptions, type QueryKey } from '@tanstack/react-query';
import { clearCache, readCache, writeCache } from './mmkv-cache';

export interface CachedQueryOptionsInputs<T> {
  queryKey: QueryKey;
  cacheKey: string;
  /** Must throw on failure: a returned fallback would be cached as a success for the whole staleTime. */
  fetch: () => Promise<unknown>;
  parse: (raw: unknown) => T | null;
  /** At most the server's `max-age`. */
  staleTime: number;
  retiredCacheKeys?: readonly string[];
  /** Must keep the server's shape so `parse` reads it back. */
  toCopy?: (raw: unknown, value: T) => unknown;
}

function parseResponse<T>(parse: CachedQueryOptionsInputs<T>['parse'], raw: unknown, cacheKey: string): T {
  const unparsable = `${cacheKey}: the response could not be parsed`;
  let value: T | null;
  try {
    value = parse(raw);
  } catch (error) {
    throw new Error(`${unparsable}. ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
  if (value === null) throw new Error(unparsable);
  return value;
}

export function cachedQueryOptions<T>(inputs: CachedQueryOptionsInputs<T>) {
  const { queryKey, cacheKey, parse, staleTime, retiredCacheKeys = [], toCopy } = inputs;
  return queryOptions({
    queryKey,
    queryFn: async (): Promise<T> => {
      const raw = await inputs.fetch();
      const value = parseResponse(parse, raw, cacheKey);
      writeCache(cacheKey, toCopy ? toCopy(raw, value) : raw);
      for (const key of retiredCacheKeys) clearCache(key);
      return value;
    },
    initialData: () => readCache(cacheKey, parse) ?? undefined,
    // 0 renders the copy at once but counts it stale, so the query fetches on mount.
    initialDataUpdatedAt: 0,
    staleTime,
  });
}
