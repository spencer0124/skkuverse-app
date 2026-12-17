/**
 * A system report covers up to a day, so these decide which release it belongs to:
 * the one that ran through the whole window, `mixed` or `unknown`.
 */
import { describe, expect, it } from 'vitest';
import { MAX_RELEASE_STARTS, releaseDuring, sameRelease, withReleaseStart } from './diagnostics.rules';
import type { ReleaseStart } from './diagnostics.types';

const HOUR = 3_600_000;

const release = (startedAt: number, overrides: Partial<ReleaseStart> = {}): ReleaseStart => ({
  startedAt,
  ota_id: 'bundle-a',
  app_channel: 'production',
  app_version: '3.6.3',
  ...overrides,
});

describe('releaseDuring', () => {
  const updatedAtHour10 = [release(0), release(10 * HOUR, { ota_id: 'bundle-b' })];

  it.each([
    ['before the update', 1, 9, 'bundle-a'],
    ['up to the millisecond before it', 1, 10 - 1 / HOUR, 'bundle-a'],
    ['up to the update', 1, 10, 'mixed'],
    ['across it', 1, 24, 'mixed'],
    ['from the update on', 10, 24, 'bundle-b'],
    ['after it', 11, 24, 'bundle-b'],
    ['of no length, as a single event has', 12, 12, 'bundle-b'],
  ])('names the bundle of a window %s', (_window, from, to, expected) => {
    // Act
    const attribution = releaseDuring(updatedAtHour10, { from: from * HOUR, to: to * HOUR });

    // Assert
    expect(attribution.ota_id).toBe(expected);
  });

  it('keeps the fields a mixed window agrees on', () => {
    // Act
    const attribution = releaseDuring(updatedAtHour10, { from: HOUR, to: 24 * HOUR });

    // Assert
    expect(attribution).toEqual({ ota_id: 'mixed', app_channel: 'production', app_version: '3.6.3' });
  });

  it('says mixed when the window leaves a bundle and returns to it', () => {
    // Arrange
    const history = [...updatedAtHour10, release(20 * HOUR)];

    // Act
    const attribution = releaseDuring(history, { from: HOUR, to: 24 * HOUR });

    // Assert
    expect(attribution.ota_id).toBe('mixed');
  });

  it.each([
    ['an empty history', []],
    ['a history that begins inside the window', [release(5 * HOUR)]],
  ])('says unknown for %s', (_case, history) => {
    // Act
    const attribution = releaseDuring(history, { from: HOUR, to: 24 * HOUR });

    // Assert
    expect(attribution).toEqual({ ota_id: 'unknown', app_channel: 'unknown', app_version: 'unknown' });
  });
});

describe('sameRelease', () => {
  it('is the same release when it starts again later', () => {
    // Act
    const same = sameRelease(release(0), release(5 * HOUR));

    // Assert
    expect(same).toBe(true);
  });

  it.each([
    ['bundle', { ota_id: 'bundle-b' }],
    ['store version', { app_version: '3.7.0' }],
    ['channel', { app_channel: 'beta' }],
  ])('is a new release when the %s changes', (_field, change) => {
    // Act
    const same = sameRelease(release(0), release(HOUR, change));

    // Assert
    expect(same).toBe(false);
  });

  it('is a new release when none started before', () => {
    // Act
    const same = sameRelease(undefined, release(0));

    // Assert
    expect(same).toBe(false);
  });
});

describe('withReleaseStart', () => {

  it('keeps the newest starts', () => {
    // Arrange
    const starts = Array.from({ length: MAX_RELEASE_STARTS + 5 }, (_, n) => release(n, { ota_id: `bundle-${n}` }));

    // Act
    const history = starts.reduce<readonly ReleaseStart[]>(withReleaseStart, []);

    // Assert
    expect(history).toEqual(starts.slice(-MAX_RELEASE_STARTS));
  });
});
