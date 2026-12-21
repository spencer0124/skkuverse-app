import { describe, expect, it } from 'vitest';
import { parseOrThrow, type ApiEnvelope } from '@skkuverse/shared';
import production from './__fixtures__/server-map-config.production-ko.json';
import campusOverlays from './__fixtures__/map-overlays-campus-live.json';
import { distanceMeters } from './campus-proximity.rules';
import { mapOverlaysSchema } from './overlay.schema';
import { DEFAULT_CAMPUS_RADIUS_M, DEFAULT_MAP_CONFIG, DEFAULT_NAVER_STYLE_ID, FALLBACK_CAMPUS } from './map.constants';

describe('DEFAULT_MAP_CONFIG campuses', () => {
  it('frame each campus where production does', () => {
    const served = production.data.campuses.map(({ radiusM: _radius, ...campus }) => campus);

    const bundled = DEFAULT_MAP_CONFIG.campuses;

    expect(bundled).toStrictEqual(served);
  });

  it('fall back to the first campus production serves', () => {
    expect(DEFAULT_MAP_CONFIG.campuses[0]).toBe(FALLBACK_CAMPUS);
  });

  it('fall back to the radius production serves', () => {
    expect(production.data.campuses.map((c) => c.radiusM)).toStrictEqual([DEFAULT_CAMPUS_RADIUS_M, DEFAULT_CAMPUS_RADIUS_M]);
  });
});

describe('DEFAULT_MAP_CONFIG layers', () => {
  it.each(DEFAULT_MAP_CONFIG.layers.map((layer) => [layer.id, layer] as const))(
    'serve %s as production does, from the same endpoint',
    (id, layer) => {
      const served = production.data.layers.find((l) => l.id === id);

      expect(served).toMatchObject({
        label: layer.label,
        endpoint: layer.endpoint,
        markerStyle: layer.markerStyle,
        defaultVisibleWhen: layer.defaultVisibleWhen,
        userConfigurable: layer.userConfigurable,
        chipGroupId: layer.chipGroupId,
      });
    },
  );

  it('draw both building layers from one endpoint, so two toggles cost one fetch', () => {
    expect(new Set(DEFAULT_MAP_CONFIG.layers.map((layer) => layer.endpoint)).size).toBe(1);
  });
});

describe('DEFAULT_CAMPUS_RADIUS_M', () => {
  const [first, second] = DEFAULT_MAP_CONFIG.campuses;
  const spacing = distanceMeters(first.centerLat, first.centerLng, second.centerLat, second.centerLng);

  it('keeps two campus circles from overlapping', () => {
    expect(DEFAULT_CAMPUS_RADIUS_M).toBeLessThan(spacing / 2);
  });

  it('reaches every building production serves, from its own campus centre', () => {
    const overlays = parseOrThrow(mapOverlaysSchema, (campusOverlays as unknown as ApiEnvelope<unknown>).data, 'map.overlays');
    const reach = overlays.flatMap((overlay) => {
      const campus = DEFAULT_MAP_CONFIG.campuses.find((c) => c.id === overlay.campus);
      return overlay.kind === 'marker' && campus
        ? [distanceMeters(overlay.lat, overlay.lng, campus.centerLat, campus.centerLng)]
        : [];
    });

    expect(reach.length).toBe(overlays.length);
    expect(Math.max(...reach)).toBeLessThanOrEqual(DEFAULT_CAMPUS_RADIUS_M);
  });
});

describe('DEFAULT_NAVER_STYLE_ID', () => {
  it('is the style production serves', () => {
    expect(DEFAULT_NAVER_STYLE_ID).toBe(production.data.naver.styleId);
  });

  it('is what the bundled config starts from', () => {
    expect(DEFAULT_MAP_CONFIG.naver.styleId).toBe(DEFAULT_NAVER_STYLE_ID);
  });
});
