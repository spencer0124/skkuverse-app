import { describe, expect, test } from 'vitest';
import { shouldIncrementBadge } from './notification-badge.rules';

const banner = { title: 'New notice', body: 'Scholarship' };

describe('shouldIncrementBadge: which push adds to the badge', () => {
  test('a notice push that carries a notification block does', () => {
    expect(shouldIncrementBadge({ notification: banner, data: { type: 'notice' } })).toBe(true);
  });

  test('a data-only notice push does not, since it draws no banner for the user to read', () => {
    expect(shouldIncrementBadge({ data: { type: 'notice' } })).toBe(false);
  });

  test.each([
    ['another type', { type: 'miniapp' }],
    ['no type', { sourceId: 'skku' }],
    ['no data at all', undefined],
  ])('a pushed banner with %s does not, since it never leads to the notices tab', (_case, data) => {
    expect(shouldIncrementBadge({ notification: banner, data })).toBe(false);
  });
});
