import { describe, expect, it } from 'vitest';
import { buildingDetailQueryOptions, buildingInsideSearchQueryOptions, buildingSearchQueryOptions } from './building.client';

describe('building query keys', () => {
  it('keys a detail by its skku id', () => {
    const key = buildingDetailQueryOptions(31).queryKey;

    expect(key).toStrictEqual(['building', 'detail', 31]);
  });

  it('keys a search by query and campus', () => {
    const scoped = buildingSearchQueryOptions('경영', 'hssc').queryKey;
    const all = buildingSearchQueryOptions('경영').queryKey;

    expect(scoped).toStrictEqual(['building', 'search', '경영', 'hssc']);
    expect(all).toStrictEqual(['building', 'search', '경영', undefined]);
  });

  it('keys a search inside a building by the building and the query, apart from the global search', () => {
    const key = buildingInsideSearchQueryOptions(61, '프린터').queryKey;

    expect(key).toStrictEqual(['building', 'inside-search', 61, '프린터']);
  });

  it('asks nothing for a blank query', () => {
    expect(buildingInsideSearchQueryOptions(61, '  ').enabled).toBe(false);
    expect(buildingInsideSearchQueryOptions(61, '수선').enabled).toBe(true);
  });
});
