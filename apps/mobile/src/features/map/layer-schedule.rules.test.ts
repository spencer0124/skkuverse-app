import { describe, it, expect } from 'vitest';
import { kstMinutesOfDay } from '@skkuverse/shared';
import type { MapLayerDef } from './map-config.types';
import { isDailyWindowOpen, nextDailyBoundaryAfter, scheduledLayerWindows } from './layer-schedule.rules';

const at = (iso: string) => Date.parse(iso);

const DAY = { start: '11:00', end: '18:00' };
const NIGHT = { start: '18:00', end: '00:00' };

describe('kstMinutesOfDay — derived from the epoch, never from the device', () => {
  it('reads a KST wall-clock time back as its own minute', () => {
    expect(kstMinutesOfDay(at('2026-08-28T00:00:00+09:00'))).toBe(0);
    expect(kstMinutesOfDay(at('2026-08-28T11:00:00+09:00'))).toBe(11 * 60);
    expect(kstMinutesOfDay(at('2026-08-28T12:34:00+09:00'))).toBe(12 * 60 + 34);
    expect(kstMinutesOfDay(at('2026-08-28T23:59:00+09:00'))).toBe(1439);
  });

  it('reads an instant, not a wall clock', () => {
    expect(kstMinutesOfDay(at('2026-08-28T03:00:00Z'))).toBe(
      kstMinutesOfDay(at('2026-08-28T12:00:00+09:00')),
    );
    expect(kstMinutesOfDay(at('2026-08-27T22:00:00-05:00'))).toBe(
      kstMinutesOfDay(at('2026-08-28T12:00:00+09:00')),
    );
  });

  it('stays in range for an instant before the epoch', () => {
    const minutes = kstMinutesOfDay(at('1969-07-20T20:17:00Z'));
    expect(minutes).toBeGreaterThanOrEqual(0);
    expect(minutes).toBeLessThan(1440);
  });
});

describe('isDailyWindowOpen — half-open, and wrapping when it must', () => {
  it('is open inside an ordinary window and shut outside it', () => {
    expect(isDailyWindowOpen(DAY, 12 * 60)).toBe(true);
    expect(isDailyWindowOpen(DAY, 9 * 60)).toBe(false);
    expect(isDailyWindowOpen(DAY, 19 * 60)).toBe(false);
  });

  it('includes the start and excludes the end', () => {
    expect(isDailyWindowOpen(DAY, 11 * 60)).toBe(true);
    expect(isDailyWindowOpen(DAY, 18 * 60)).toBe(false);
  });

  it('wraps past midnight when start > end', () => {
    expect(isDailyWindowOpen(NIGHT, 19 * 60)).toBe(true);
    expect(isDailyWindowOpen(NIGHT, 23 * 60 + 59)).toBe(true);
    expect(isDailyWindowOpen(NIGHT, 0)).toBe(false);
    expect(isDailyWindowOpen(NIGHT, 12 * 60)).toBe(false);
  });

  it('keeps the small hours open for a window that runs into them', () => {
    const lateBar = { start: '18:00', end: '02:00' };
    expect(isDailyWindowOpen(lateBar, 60)).toBe(true);
    expect(isDailyWindowOpen(lateBar, 2 * 60)).toBe(false);
    expect(isDailyWindowOpen(lateBar, 12 * 60)).toBe(false);
  });

  it('reads an unparseable bound as shut', () => {
    expect(isDailyWindowOpen({ start: '18:00', end: '24:00' }, 20 * 60)).toBe(false);
    expect(isDailyWindowOpen({ start: 'x', end: '18:00' }, 12 * 60)).toBe(false);
  });
});

describe('nextDailyBoundaryAfter — what the timer is armed at', () => {
  it('picks the soonest edge still ahead', () => {
    const noon = at('2026-08-28T12:00:00+09:00');
    expect(nextDailyBoundaryAfter([DAY], noon)).toBe(at('2026-08-28T18:00:00+09:00'));
  });

  it('rolls to tomorrow once every edge has passed', () => {
    const evening = at('2026-08-28T19:00:00+09:00');
    expect(nextDailyBoundaryAfter([DAY], evening)).toBe(at('2026-08-29T11:00:00+09:00'));
  });

  it('never returns the boundary it is standing on', () => {
    const sharp = at('2026-08-28T18:00:00+09:00');
    const next = nextDailyBoundaryAfter([DAY], sharp);
    expect(next).toBe(at('2026-08-29T11:00:00+09:00'));
    expect(next!).toBeGreaterThan(sharp);
  });

  it('takes the earliest across several windows', () => {
    const noon = at('2026-08-28T12:00:00+09:00');
    expect(nextDailyBoundaryAfter([DAY, NIGHT], noon)).toBe(
      at('2026-08-28T18:00:00+09:00'),
    );
    expect(nextDailyBoundaryAfter([DAY, NIGHT], at('2026-08-28T20:00:00+09:00'))).toBe(
      at('2026-08-29T00:00:00+09:00'),
    );
  });

  it('returns null when there is nothing to wait for', () => {
    expect(nextDailyBoundaryAfter([], at('2026-08-28T12:00:00+09:00'))).toBeNull();
    expect(
      nextDailyBoundaryAfter([{ start: 'x', end: 'y' }], at('2026-08-28T12:00:00+09:00')),
    ).toBeNull();
  });

  it('never asks for a delay longer than a day', () => {
    const noon = at('2026-08-28T12:00:00+09:00');
    const next = nextDailyBoundaryAfter([DAY, NIGHT], noon)!;
    expect(next - noon).toBeGreaterThan(0);
    expect(next - noon).toBeLessThanOrEqual(86_400_000);
  });
});

describe('scheduledLayerWindows — the daily edges a layer can appear or vanish at', () => {
  const layer = (id: string, defaultVisibleWhen: MapLayerDef['defaultVisibleWhen']): MapLayerDef => ({
    id,
    label: id,
    defaultVisibleWhen,
    endpoint: '/map/overlays/event',
    chipGroupId: null,
    userConfigurable: true,
  });

  it('collects the windows of scheduled layers in layer order, and nothing from the others', () => {
    expect(
      scheduledLayerWindows([
        layer('a', { kind: 'scheduled', windows: [NIGHT] }),
        layer('b', { kind: 'always' }),
        layer('c', null),
        layer('d', { kind: 'never' }),
        layer('e', { kind: 'scheduled', windows: [DAY] }),
      ]),
    ).toEqual([NIGHT, DAY]);
  });
});
