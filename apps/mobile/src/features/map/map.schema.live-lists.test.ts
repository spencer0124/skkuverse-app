import { describe, it, expect } from 'vitest';
import { parseOrThrow, type ApiEnvelope } from '@skkuverse/shared';
import { mapConfigSchema } from './map-config.schema';
import { mapOverlaysSchema } from './overlay.schema';
import liveConfig from './__fixtures__/map-config-lists-live.json';
import liveOverlays from './__fixtures__/map-overlays-event-lists-live.json';
import { defaultFacetSelection, filterByFacets, sortForList } from './eventmap/event-list.rules';

const parseMapConfig = (envelope: ApiEnvelope<unknown>) => parseOrThrow(mapConfigSchema, envelope.data, 'map.config');
const parseOverlayData = (envelope: ApiEnvelope<unknown>) =>
  parseOrThrow(mapOverlaysSchema, envelope.data, 'map.overlays');

const CONFIG = parseMapConfig(liveConfig as unknown as ApiEnvelope<unknown>);
const OVERLAYS = parseOverlayData(liveOverlays as unknown as ApiEnvelope<unknown>);
const listOf = (chipId: string) => CONFIG.chips.find((c) => c.id === chipId)!.list!;
const onLayer = (layerId: string) => OVERLAYS.filter((o) => o.layerId === layerId);

describe('the live lists, parsed whole', () => {
  it('keeps every overlay', () => {
    expect(OVERLAYS).toHaveLength(liveOverlays.data.overlays.length);
  });

  it('reads each list the server authored, and none on the others', () => {
    expect(listOf('eskara26_view_bar').facets.map((f) => f.id)).toEqual(['day']);
    expect(listOf('eskara26_view_booth').facets.map((f) => [f.id, f.select])).toEqual([
      ['day', 'required'],
      ['org', 'optional'],
    ]);
    expect(listOf('eskara26_view_booth').sort).toEqual({ key: 'order', scopeFacetId: 'day' });
    expect(listOf('eskara26_view_food').sort).toEqual({ key: 'title', scopeFacetId: null });
    const withList = CONFIG.chips.filter((c) => c.list !== null).map((c) => c.id);
    expect(withList).toEqual(['eskara26_view_bar', 'eskara26_view_booth', 'eskara26_view_food']);
  });

  it('opens a booth list on today\'s day and on 운영 전체', () => {
    const booth = listOf('eskara26_view_booth');
    expect(defaultFacetSelection(booth, Date.parse('2026-09-24T12:00:00+09:00'))).toEqual({
      day: ['day1'],
      org: ['council', 'club'],
    });
    expect(defaultFacetSelection(booth, Date.parse('2026-10-02T19:00:00+09:00')).day).toEqual(['day2']);
    expect(booth.facets[0]!.options.map((o) => o.label)).toEqual(['10/1(목)', '10/2(금)']);
  });
});

describe('the live lists, filtered the way the sheet filters them', () => {
  it('puts every pub under its night, and the two-night ones under both', () => {
    const bar = listOf('eskara26_view_bar');
    const pubs = onLayer('eskara26_bar');
    const day1 = filterByFacets(pubs, bar, { day: ['day1'] });
    const day2 = filterByFacets(pubs, bar, { day: ['day2'] });
    const both = day1.filter((p) => day2.includes(p));
    expect(new Set([...day1, ...day2]).size).toBe(pubs.length);
    expect(both.every((p) => p.hours.length === 2)).toBe(true);
    expect(both.length).toBeGreaterThan(0);
  });

  it('lists the food trucks in 가나다 order', () => {
    const food = listOf('eskara26_view_food');
    const titles = sortForList(onLayer('eskara26_food'), food, { day: ['day1'] }).map((p) => p.text.ko);
    expect(titles).toEqual([...titles].sort());
    expect(titles[0]).toBe('건강가족');
  });
});
