import { describe, expect, it } from 'vitest';
import { layerOverlaysQueryOptions, mapConfigQueryOptions } from './map.client';

describe('map query keys', () => {
  it('keys the config alone', () => {
    const key = mapConfigQueryOptions().queryKey;

    expect(key).toStrictEqual(['map', 'config']);
  });

  it('keys overlays by their source endpoint', () => {
    const key = layerOverlaysQueryOptions('/map/overlays/campus', true).queryKey;

    expect(key).toStrictEqual(['map', 'layer', 'overlays', '/map/overlays/campus']);
  });
});
