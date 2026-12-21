import { queryOptions } from '@tanstack/react-query';
import { ApiEndpoints, cachedQueryOptions, parseOrThrow, safeGet } from '@skkuverse/shared';
import { mapConfigSchema } from './map-config.schema';
import { mapOverlaysSchema } from './overlay.schema';
import type { MapConfig } from './map-config.types';
import type { MapOverlay } from './overlay.types';

export const MAP_CONFIG_KEY = ['map', 'config'] as const;

const MAP_CONFIG_STALE_MS = 5 * 60_000;
const MAP_CONFIG_GC_MS = 30 * 60_000;
export const LAYER_OVERLAYS_STALE_MS = 60_000;

export const MAP_LAYER_OVERLAYS_KEY = ['map', 'layer', 'overlays'] as const;

async function fetchMapConfig(): Promise<unknown> {
  const result = await safeGet(ApiEndpoints.mapConfig(), (envelope) => envelope.data);
  if (result.ok) return result.data;
  if (__DEV__) {
    console.debug('[map] config API failed:', result.failure);
  }
  throw result.failure;
}

export function mapConfigQueryOptions() {
  return queryOptions({
    ...cachedQueryOptions<MapConfig>({
      queryKey: MAP_CONFIG_KEY,
      cacheKey: 'map:config:v1',
      fetch: fetchMapConfig,
      parse: (raw) => parseOrThrow(mapConfigSchema, raw, 'GET /map/config'),
      staleTime: MAP_CONFIG_STALE_MS,
    }),
    gcTime: MAP_CONFIG_GC_MS,
  });
}

export function layerOverlaysQueryOptions(endpoint: string, enabled: boolean) {
  return queryOptions<MapOverlay[]>({
    queryKey: [...MAP_LAYER_OVERLAYS_KEY, endpoint],
    queryFn: async () => {
      const result = await safeGet(endpoint, (envelope) =>
        parseOrThrow(mapOverlaysSchema, envelope.data, 'GET /map/overlays'),
      );
      if (result.ok) return result.data;
      throw result.failure;
    },
    enabled,
    staleTime: LAYER_OVERLAYS_STALE_MS,
  });
}
