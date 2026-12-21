import { describe, expect, it } from 'vitest';
import { DEFAULT_MAP_CONFIG } from './map.constants';
import { mapConfigSchema } from './map-config.schema';

const parseWith = (layers: unknown) => mapConfigSchema.safeParse({ layers, campuses: [], chips: [] });

describe('mapConfigSchema floor', () => {
  it('fails when every served layer is null', () => {
    const out = parseWith([null, null]);

    expect(out.success).toBe(false);
  });

  it('fails when every served layer is a scalar', () => {
    const out = parseWith([5, 5]);

    expect(out.success).toBe(false);
  });

  it('fails when the only surviving layer has an unreadable default visibility', () => {
    const out = parseWith([null, { id: 'a', defaultVisibleWhen: { kind: 'bogus' } }]);

    expect(out.success).toBe(false);
  });

  it('keeps an empty served list as a config with no layers', () => {
    const out = parseWith([]);

    expect(out.success && out.data).not.toBe(DEFAULT_MAP_CONFIG);
    expect(out.success && out.data.layers).toStrictEqual([]);
  });
});
