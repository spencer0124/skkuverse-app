import { beforeEach, describe, expect, it, vi } from 'vitest';
import { transitSheetQueue } from './transit.store';

beforeEach(() => {
  transitSheetQueue.consume();
});

describe('transitSheetQueue', () => {
  it('hands a set request to its one consumer, once', () => {
    transitSheetQueue.set({ kind: 'line', groupId: 'hssc', source: 'deeplink' });

    expect(transitSheetQueue.consume()).toStrictEqual({ kind: 'line', groupId: 'hssc', source: 'deeplink' });
    expect(transitSheetQueue.consume()).toBeNull();
  });

  it('keeps the last request set before it is consumed', () => {
    transitSheetQueue.set({ kind: 'line', groupId: 'hssc', source: 'deeplink' });
    transitSheetQueue.set({ kind: 'subway_station', stationId: 'hyehwa', line: '4', source: 'deeplink' });

    expect(transitSheetQueue.consume()).toStrictEqual({ kind: 'subway_station', stationId: 'hyehwa', line: '4', source: 'deeplink' });
  });

  it('tells a subscriber on every set, until it unsubscribes', () => {
    const listener = vi.fn();
    const unsubscribe = transitSheetQueue.subscribe(listener);

    transitSheetQueue.set({ kind: 'line', groupId: 'hssc', source: 'deeplink' });
    unsubscribe();
    transitSheetQueue.set({ kind: 'line', groupId: 'jongro07', source: 'deeplink' });

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
