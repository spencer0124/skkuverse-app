/**
 * The approximate view count a notice list row shows after its date.
 */
import { describe, expect, it } from 'vitest';
import { tpl, type AppLanguage } from '@skkuverse/shared';
import { toViewCountText } from './notice-views.rules';

const inLanguage = (lang: AppLanguage) => (views: number) =>
  toViewCountText(views, lang, (key, ...args) => tpl(lang, key, ...args));

describe('toViewCountText', () => {
  it.each([
    [840, '조회 840'],
    [1, '조회 1'],
    [999, '조회 999'],
    [1_000, '조회 1,000'],
    [1_234, '조회 1,234'],
    [9_999, '조회 9,999'],
    [10_000, '조회 1만'],
    [10_001, '조회 1만'],
    [29_400, '조회 2.9만'],
    [29_999, '조회 2.9만'],
    [30_000, '조회 3만'],
    [118_900, '조회 11.8만'],
    [458_000, '조회 45.8만'],
    [999_999, '조회 99.9만'],
    [1_000_000, '조회 100만'],
    [12_345_678, '조회 1,234만'],
    [100_000_000, '조회 1억'],
  ])('reads %i in Korean as %s', (views, expected) => {
    // Act & Assert
    expect(inLanguage('ko')(views)).toBe(expected);
  });

  it.each([
    [1, '1 view'],
    [840, '840 views'],
    [999, '999 views'],
    [1_000, '1K views'],
    [1_234, '1.2K views'],
    [29_400, '29.4K views'],
    [118_900, '118.9K views'],
    [999_999, '999.9K views'],
    [1_000_000, '1M views'],
    [1_250_000, '1.2M views'],
  ])('reads %i in English as %s', (views, expected) => {
    // Act & Assert
    expect(inLanguage('en')(views)).toBe(expected);
  });

  it.each([
    [840, '浏览 840'],
    [1_234, '浏览 1,234'],
    [29_400, '浏览 2.9万'],
    [30_000, '浏览 3万'],
    [1_000_000, '浏览 100万'],
  ])('reads %i in Chinese as %s', (views, expected) => {
    // Act & Assert
    expect(inLanguage('zh')(views)).toBe(expected);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])('shows nothing for %d, an unknown count', (views) => {
    // Act & Assert
    expect(inLanguage('ko')(views)).toBeNull();
  });
});
