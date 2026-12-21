import { describe, expect, it } from 'vitest';
import { layerOverlaysQueryOptions, mapConfigQueryOptions, MAP_LAYER_OVERLAYS_KEY } from './map.client';

describe('map query keys', () => {
  it('keys the config alone', () => {
    const key = mapConfigQueryOptions().queryKey;

    expect(key).toStrictEqual(['map', 'config']);
  });

  it('keys overlays by their source endpoint', () => {
    const key = layerOverlaysQueryOptions('/map/overlays/campus', true).queryKey;

    expect(key).toStrictEqual(['map', 'layer', 'overlays', '/map/overlays/campus']);
  });

  it('keys every overlay entry under the exported prefix, so invalidating the prefix reaches them all', () => {
    const keys = ['/map/overlays/campus', '/map/overlays/event'].map((endpoint) =>
      layerOverlaysQueryOptions(endpoint, true).queryKey.slice(0, MAP_LAYER_OVERLAYS_KEY.length),
    );

    expect(keys).toStrictEqual([[...MAP_LAYER_OVERLAYS_KEY], [...MAP_LAYER_OVERLAYS_KEY]]);
  });
});

describe('map query freshness', () => {
  it('holds overlays no longer than the server’s max-age=60 on the festival route', () => {
    const options = layerOverlaysQueryOptions('/map/overlays/event', true);

    expect(options.staleTime).toBe(60_000);
  });

  it('holds the config copy fresh for five minutes', () => {
    const options = mapConfigQueryOptions();

    expect(options.staleTime).toBe(5 * 60_000);
  });
});
