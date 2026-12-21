import { describe, it, expect } from 'vitest';
import { parseOrThrow, type ApiEnvelope } from '@skkuverse/shared';
import { mapConfigSchema } from './map-config.schema';
import liveConfig from './__fixtures__/map-config-live.json';
import { toChipLayers } from './chips.rules';
import { defaultVisibleAt } from './layers.rules';

const parseMapConfig = (envelope: ApiEnvelope<unknown>) => parseOrThrow(mapConfigSchema, envelope.data, 'map.config');

const CONFIG = parseMapConfig(liveConfig as unknown as ApiEnvelope<unknown>);
const layerIds = CONFIG.layers.map((l) => l.id);

describe('the live response, parsed whole', () => {
  it('keeps every layer and every chip', () => {
    expect(CONFIG.layers).toHaveLength(liveConfig.data.layers.length);
    expect(CONFIG.chips).toHaveLength(liveConfig.data.chips.length);
  });

  it('reads the camera defaults rather than falling back to them', () => {
    expect(CONFIG.cameraDefaults.markerFocus.zoom).toBe(
      liveConfig.data.cameraDefaults.markerFocus.zoom,
    );
    expect(CONFIG.cameraDefaults.campusFocus.durationMs).toBe(
      liveConfig.data.cameraDefaults.campusFocus.durationMs,
    );
  });

  it('puts the building layers outside every chip group', () => {
    const buildings = CONFIG.layers.filter((l) => l.endpoint === '/map/overlays/campus');
    expect(buildings.length).toBeGreaterThan(0);
    for (const layer of buildings) expect(layer.chipGroupId).toBeNull();
  });

  it('reads the geometry that used to be hardcoded', () => {
    const numbers = CONFIG.layers.find((l) => l.markerStyle === 'numberCircle');
    const labels = CONFIG.layers.find((l) => l.markerStyle === 'textLabel');
    const pin = CONFIG.layers.find((l) => l.markerStyle === 'placeDot');
    expect(numbers?.style?.size).toBeGreaterThan(0);
    expect(labels?.style?.zIndex).toBeGreaterThan(0);
    expect(pin?.style?.width).toBeGreaterThan(0);
    expect(pin?.style?.height).toBeGreaterThan(0);
  });

  it('leaves no chip pointing at a layer that is not served', () => {
    for (const chip of CONFIG.chips) {
      if (chip.action.kind !== 'focus') continue;
      for (const id of chip.action.layerIds) expect(layerIds).toContain(id);
    }
  });

  it('resolves every focus chip to a real visibility write', () => {
    const focusChips = CONFIG.chips.filter((c) => c.action.kind === 'focus');
    expect(focusChips.length).toBeGreaterThan(0);
    for (const chip of focusChips) {
      const next = toChipLayers(chip, CONFIG.layers);
      expect(next, `chip ${chip.id} resolves no group`).not.toBeNull();
      for (const id of Object.keys(next ?? {})) {
        expect(CONFIG.layers.find((l) => l.id === id)?.chipGroupId).not.toBeNull();
      }
    }
  });

  it('leaves no chip label unresolved by the server i18n table', () => {
    for (const chip of CONFIG.chips) expect(chip.label).not.toMatch(/^map\.chip\./);
    for (const layer of CONFIG.layers) expect(layer.label).not.toMatch(/^map\.layer\./);
  });

  it('reads a usable defaultVisibleWhen for EVERY served layer', () => {
    for (const layer of CONFIG.layers) {
      expect(layer.defaultVisibleWhen, `layer ${layer.id}`).not.toBeNull();
    }
  });

  it('marks exactly the synthesised chip as the way back', () => {
    const reset = CONFIG.chips.find((c) => c.id === 'eskara-2026_all');
    expect(reset).toBeDefined();
    expect(reset!.isReset).toBe(true);
    for (const chip of CONFIG.chips) {
      if (chip.id === 'eskara-2026_all') continue;
      expect(chip.isReset, `chip ${chip.id}`).toBe(false);
    }
  });

  it('carries a real day/night split, not just a parseable one', () => {
    const noon = Date.parse('2026-08-28T12:00:00+09:00');
    const dusk = Date.parse('2026-08-28T19:00:00+09:00');
    const scheduled = CONFIG.layers.filter(
      (l) => l.defaultVisibleWhen?.kind === 'scheduled',
    );
    expect(scheduled.length).toBeGreaterThan(0);
    expect(
      scheduled.some((l) => defaultVisibleAt(l, noon) !== defaultVisibleAt(l, dusk)),
    ).toBe(true);
  });

  it('resolves a narrowing chip to a write that names its own layer', () => {
    const stage = CONFIG.chips.find((c) => c.id === 'eskara26_view_stage');
    expect(stage).toBeDefined();
    const target = toChipLayers(stage!, CONFIG.layers);
    expect(target?.eskara26_stage).toBe(true);
    expect(target?.eskara26_bar).toBe(false);
  });
});
