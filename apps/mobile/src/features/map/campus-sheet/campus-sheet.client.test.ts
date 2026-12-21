import { describe, expect, it } from 'vitest';
import { campusSectionsQueryOptions } from './campus-sheet.client';

describe('campus sections query key', () => {
  it('keys the sections alone', () => {
    const key = campusSectionsQueryOptions().queryKey;

    expect(key).toStrictEqual(['campus', 'sections']);
  });
});
