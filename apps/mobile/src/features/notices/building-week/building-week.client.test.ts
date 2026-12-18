/**
 * The week is read with the user's ID token, so it waits for a signed-in user: no request goes out
 * before the launch knows the user or while no one is signed in, and one goes as soon as a user is.
 * Only the HTTP transport is a double; the real client, parser and React Query run.
 */
import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { getApiClient } from '@skkuverse/shared';
import live from './__fixtures__/building-week.json';
import { buildingWeekQueryOptions } from './building-week.client';
import type { BuildingWeekAccess } from './building-week.types';

const FROM = '2026-12-01';
const TO = '2026-12-07';

/** A server that answers every request with the live fixture, and records each path it was sent. */
function serveWeek(): string[] {
  const paths: string[] = [];
  getApiClient().defaults.adapter = async (config) => {
    paths.push(config.url ?? '');
    return { data: { meta: { code: 200 }, data: live.data }, status: 200, statusText: 'OK', headers: {}, config };
  };
  return paths;
}

function observeWeek(access: BuildingWeekAccess) {
  const observer = new QueryObserver(new QueryClient(), buildingWeekQueryOptions(FROM, TO, access));
  observer.subscribe(() => {});
  return observer;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('the week query and the signed-in user', () => {
  it.each(['pending', 'signedOut'] as const)('sends no request while the user is %s', async (access) => {
    // Arrange
    const paths = serveWeek();

    // Act
    const observer = observeWeek(access);
    await settle();

    // Assert
    expect(paths).toEqual([]);
    expect(observer.getCurrentResult().fetchStatus).toBe('idle');
  });

  it('sends one request once a user signs in, and reads the week from it', async () => {
    // Arrange
    const paths = serveWeek();
    const observer = observeWeek('pending');
    await settle();

    // Act
    observer.setOptions(buildingWeekQueryOptions(FROM, TO, 'signedIn'));

    // Assert
    await vi.waitFor(() => expect(observer.getCurrentResult().isSuccess).toBe(true));
    expect(paths).toEqual(['/v2/notices/places']);
    expect(observer.getCurrentResult().data?.from).toBe(live.data.from);
  });
});
