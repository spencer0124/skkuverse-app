import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ROOT_PRESENTATION } from '../sheet-stack.constants';
import type { MapSheetEntry, MapSheetRequest } from '../sheet-stack.types';
import type { MapSheetViewProps, MapSheetViewTable } from '../sheet-views.types';
import { MapSheetBodyChain } from './MapSheetBodyChain';

const LineView = () => null;
const StopView = () => null;
const BuildingCard = () => null;
const keyOf = (request: MapSheetRequest) => JSON.stringify(request);

const VIEWS: Partial<MapSheetViewTable> = {
  line: { presentation: 'swap', View: LineView, profile: 'route', label: 'transit.sheet.a11y.line', keyOf, Tracking: 'self' },
  bus_stop: { presentation: 'swap', View: StopView, profile: 'place', label: 'transit.sheet.a11y.stop', keyOf, Tracking: 'self' },
  skku_building: { presentation: 'over', View: BuildingCard, keyOf, Tracking: 'self' },
};

const LINE: MapSheetRequest = { kind: 'line', groupId: 'hssc', source: 'tab' };
const STOP: MapSheetRequest = { kind: 'bus_stop', stopId: 'hssc-1', source: 'pin' };
const BUILDING: MapSheetRequest = { kind: 'skku_building', placeId: '31', highlightSpaceCd: null, source: 'pin' };

function entryOf(id: number, request: MapSheetRequest): MapSheetEntry {
  return { id, request, key: keyOf(request), layers: {}, detent: 'min', camera: null, framed: false };
}

const ROOT = 'root body';
const SHEET = {} as MapSheetViewProps<'line'>['sheet'];

function chainOf(bodies: readonly MapSheetEntry[]): ReactNode {
  return MapSheetBodyChain({ tab: 'transit', bodies, views: VIEWS, root: ROOT, sheet: SHEET, presentation: ROOT_PRESENTATION });
}

function asElement(node: ReactNode): ReactElement<{ entry: MapSheetEntry; fallback: ReactNode }> {
  if (!isValidElement<{ entry: MapSheetEntry; fallback: ReactNode }>(node)) throw new Error('expected an element');
  return node;
}

describe('MapSheetBodyChain: a swap view mounts once per stack entry', () => {
  it('renders the root body alone when nothing is pushed', () => {
    expect(chainOf([])).toBe(ROOT);
  });

  it("keys each body by its entry's id, over the body below it", () => {
    const top = asElement(chainOf([entryOf(3, LINE), entryOf(4, STOP)]));
    expect(top.type).toBe(StopView);
    expect(top.key).toBe('4');
    const below = asElement(top.props.fallback);
    expect(below.type).toBe(LineView);
    expect(below.key).toBe('3');
    expect(below.props.fallback).toBe(ROOT);
  });

  it('gives a new entry of the same kind a new key, so React mounts a fresh view', () => {
    const first = asElement(chainOf([entryOf(3, LINE)]));
    const replaced = asElement(chainOf([entryOf(7, { ...LINE, groupId: 'jongro' })]));
    expect(first.type).toBe(replaced.type);
    expect(replaced.key).not.toBe(first.key);
  });

  it('leaves a kind that presents over the sheet out of the chain', () => {
    const top = asElement(chainOf([entryOf(3, LINE), entryOf(5, BUILDING)]));
    expect(top.type).toBe(LineView);
    expect(top.props.fallback).toBe(ROOT);
  });
});
