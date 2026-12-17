import { describe, expect, it } from 'vitest';
import { getStateFromPath } from 'expo-router/build/react-navigation/core/getStateFromPath';

// WHY: this getStateFromPath parses its query with query-string, whose decoder
// patches/query-string+7.1.3.patch points at decode-uri-component 0.5's default export.
// The expected values are what decode-uri-component 0.2.2 returned.
const config = { screens: { notice: 'notices/:sourceId/:articleNo' } };

describe('getStateFromPath query decoding', () => {
  it.each([
    ['Korean text', 'src=%ED%95%9C%EA%B8%80', { src: '한글' }],
    ['an encoded %', 'pct=100%25', { pct: '100%' }],
    ['a + beside an encoded +', 'plus=a+b%2Bc', { plus: 'a b+c' }],
    ['an encoded & and =', 'amp=x%26y%3Dz', { amp: 'x&y=z' }],
    ['a malformed escape', 'bad=%E0%A4%A', { bad: '%E0%A4%A' }],
    ['Korean text before a malformed escape', 'mixed=%ED%95%9C%E0%A4%A', { mixed: '한%E0%A4%A' }],
  ])('decodes %s', (_case, query, expected) => {
    // Act
    const state = getStateFromPath(`notices/skku-main/142082?${query}`, config);

    // Assert
    expect(state?.routes[0]?.params).toEqual({ sourceId: 'skku-main', articleNo: '142082', ...expected });
  });

  it('decodes several encoded parameters in one query', () => {
    // Act
    const state = getStateFromPath('notices/skku-main/142082?src=%ED%95%9C%EA%B8%80&pct=100%25&bad=%E0%A4%A', config);

    // Assert
    expect(state?.routes[0]?.params).toEqual({
      sourceId: 'skku-main',
      articleNo: '142082',
      src: '한글',
      pct: '100%',
      bad: '%E0%A4%A',
    });
  });
});
