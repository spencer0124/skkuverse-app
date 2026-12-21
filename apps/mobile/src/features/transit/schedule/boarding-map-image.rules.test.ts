import { describe, expect, it } from 'vitest';
import type { CardMap, LatLng } from './boarding-map.rules';
import { pickPinOnlyCardImage, type BoardingMapImages } from './boarding-map-image.rules';

const STOP: LatLng = { lat: 37.292298, lng: 126.975057 };
const ENTRIES: BoardingMapImages<string>[] = [
  { coords: STOP, sources: { ko: 'stop.ko', en: 'stop.en', zh: 'stop.zh' } },
  { coords: { lat: 37.292536, lng: 126.975077 }, sources: { ko: 'other.ko', en: 'other.en', zh: 'other.zh' } },
];

function cardMap(overrides: Partial<CardMap> = {}): CardMap {
  return { markers: [], paths: [], ...overrides };
}

const EXIT = { id: 'exit3', label: 'Exit 3', number: 3, coords: { lat: 37.2923, lng: 126.9751 } };
const WALK = { from: 'exit3', to: 'stop', points: [EXIT.coords, STOP] };

describe('pickPinOnlyCardImage', () => {
  it('returns the still of the stop in the language asked for', () => {
    expect(pickPinOnlyCardImage(ENTRIES, STOP, cardMap(), 'ko')).toBe('stop.ko');
    expect(pickPinOnlyCardImage(ENTRIES, STOP, cardMap(), 'en')).toBe('stop.en');
    expect(pickPinOnlyCardImage(ENTRIES, STOP, cardMap(), 'zh')).toBe('stop.zh');
  });

  it('tells two stops apart by their coordinates', () => {
    expect(pickPinOnlyCardImage(ENTRIES, ENTRIES[1].coords, cardMap(), 'ko')).toBe('other.ko');
  });

  it.each([
    ['at the coordinates', 0, true],
    ['just inside the tolerance', 0.9e-6, true],
    ['just outside the tolerance', 1.1e-6, false],
  ])('matches %s', (_name, offset, matches) => {
    const moved = { lat: STOP.lat + offset, lng: STOP.lng - offset };
    expect(pickPinOnlyCardImage(ENTRIES, moved, cardMap(), 'ko')).toBe(matches ? 'stop.ko' : null);
  });

  it('has no still for a stop it was not rendered for', () => {
    expect(pickPinOnlyCardImage(ENTRIES, { lat: 37.5, lng: 127.0 }, cardMap(), 'ko')).toBeNull();
  });

  it('has no still for a card with an exit or a walk, which the card draws itself', () => {
    expect(pickPinOnlyCardImage(ENTRIES, STOP, cardMap({ markers: [EXIT] }), 'ko')).toBeNull();
    expect(pickPinOnlyCardImage(ENTRIES, STOP, cardMap({ paths: [WALK] }), 'ko')).toBeNull();
  });
});
