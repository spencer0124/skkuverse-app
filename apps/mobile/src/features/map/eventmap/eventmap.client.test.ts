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
