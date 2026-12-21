import { describe, expect, it, vi } from 'vitest';
import { BuildingSheetTracking } from './building/BuildingSheetBody';
import { MapSheetCards, MapSheetViews } from './MapSheetViews';

vi.mock('./building/BuildingDetailSheet', () => ({ BuildingDetailSheet: () => null }));
vi.mock('./building/BuildingSheetBody', () => ({ BuildingSheetBody: () => null, BuildingSheetTracking: () => null }));
vi.mock('./eventmap/EventListSheet', () => ({
  EventListSheet: () => null,
  EventListSheetTracked: () => null,
  EventListTracking: () => null,
}));
vi.mock('./eventmap/EventMapPeekSheet', () => ({ EventMapPeekSheet: () => null }));
vi.mock('./eventmap/PlaceSheetBody', () => ({ PlaceSheetBody: () => null }));

describe('a building sheet view', () => {
  it('is logged by the building tracker under the card as under the body', () => {
    expect(MapSheetViews.skku_building.Tracking).toBe(BuildingSheetTracking);
    expect(MapSheetCards.skku_building.Tracking).toBe(BuildingSheetTracking);
  });
});
