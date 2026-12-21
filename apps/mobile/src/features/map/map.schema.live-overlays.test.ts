import { describe, it, expect } from 'vitest';
import { parseOrThrow, type ApiEnvelope } from '@skkuverse/shared';
import { mapOverlaysSchema } from './overlay.schema';
import campusLive from './__fixtures__/map-overlays-campus-live.json';
import eventLive from './__fixtures__/map-overlays-event-live.json';
import { overlayAnchor } from './geometry.rules';

const parseOverlayData = (envelope: ApiEnvelope<unknown>) =>
  parseOrThrow(mapOverlaysSchema, envelope.data, 'map.overlays');

const CAMPUS = parseOverlayData(campusLive as unknown as ApiEnvelope<unknown>);
const EVENT = parseOverlayData(eventLive as unknown as ApiEnvelope<unknown>);

describe('the live campus collection, parsed whole', () => {
  it('keeps every overlay the fixture holds', () => {
    expect(CAMPUS).toHaveLength(campusLive.data.overlays.length);
  });

  it('reads the geometry rather than answering Null Island', () => {
    for (const o of CAMPUS) {
      expect(o.kind).toBe('marker');
      if (o.kind !== 'marker') continue;
      expect(o.lat).toBeGreaterThan(37);
      expect(o.lat).toBeLessThan(38);
      expect(o.lng).toBeGreaterThan(126);
      expect(o.lng).toBeLessThan(128);
    }
  });

  it('draws each building on both building layers under one id', () => {
    const byLayer = new Set(CAMPUS.map((o) => o.layerId));
    expect(byLayer).toContain('building_numbers');
    expect(byLayer).toContain('building_labels');
  });

  it('serves both campuses from the one collection', () => {
    expect(new Set(CAMPUS.map((o) => o.campus))).toEqual(new Set(['hssc', 'nsc']));
  });

  it('leaves a building the stated emptiness of the booth-shaped half', () => {
    for (const o of CAMPUS) {
      expect(o.subtitle).toBeNull();
      expect(o.fields).toEqual([]);
      expect(o.actions).toEqual([]);
      expect(o.hours).toEqual([]);
    }
  });

  it('routes every tap at a building', () => {
    for (const o of CAMPUS) expect(o.tap?.kind).toBe('skku_building');
  });
});

describe('the live event collection, parsed whole', () => {
  it('keeps every overlay the fixture holds', () => {
    expect(EVENT).toHaveLength(eventLive.data.overlays.length);
  });

  it('reads the fields a building never exercises', () => {
    expect(EVENT.some((o) => o.hours.length > 0)).toBe(true);
    expect(EVENT.some((o) => o.subtitle !== null)).toBe(true);
    expect(EVENT.some((o) => o.actions.length > 0)).toBe(true);
  });

  it('keeps a place that is always open as empty hours, not as a null pair', () => {
    expect(EVENT.some((o) => o.hours.length === 0)).toBe(true);
  });

  it('carries a complete URL on every webview button', () => {
    for (const o of EVENT) {
      for (const a of o.actions) {
        if (a.actionType !== 'webview') continue;
        expect(a.actionValue).toMatch(/^https:\/\//);
      }
    }
  });

  it('addresses every tap as an event, whichever festival is live', () => {
    for (const o of EVENT) expect(o.tap?.kind).toBe('event');
  });

  it('gives every overlay an anchor the camera can fly to', () => {
    for (const o of EVENT) {
      const { lat, lng } = overlayAnchor(o);
      expect(Number.isFinite(lat)).toBe(true);
      expect(Number.isFinite(lng)).toBe(true);
    }
  });
});
