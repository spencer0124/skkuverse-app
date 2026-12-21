import { describe, expect, it } from 'vitest';
import { placeDetailsQueryOptions } from './eventmap.client';

describe('place details query key', () => {
  it('keys the details by the overlay endpoint with /details appended', () => {
    const key = placeDetailsQueryOptions('/map/overlays/event').queryKey;

    expect(key).toStrictEqual(['eventmap', 'place', 'details', '/map/overlays/event/details']);
  });

  it('keys a missing endpoint as null and asks for nothing', () => {
    const options = placeDetailsQueryOptions(null);

    expect(options.queryKey).toStrictEqual(['eventmap', 'place', 'details', null]);
    expect(options.enabled).toBe(false);
  });
});

describe('place details freshness', () => {
  it('holds the details no longer than the overlays they describe, max-age=60 on the festival route', () => {
    const options = placeDetailsQueryOptions('/map/overlays/event');

    expect(options.staleTime).toBe(60_000);
  });
});
