import { describe, it, expect } from 'vitest';
import { resolveAppLanguage, toNotificationLocale } from './language.rules';

const locales = (...codes: (string | null)[]) => codes.map((languageCode) => ({ languageCode }));

describe('resolveAppLanguage', () => {
  it.each([
    ['the top language when the app supports it', locales('ko', 'en'), 'ko'],
    ['Chinese, which the app supports', locales('zh', 'ko'), 'zh'],
    ['the next supported language after an unsupported top one', locales('fr', 'ja', 'ko', 'en'), 'ko'],
    ['past a locale with no language code', locales(null, 'en'), 'en'],
    ['English when no language is supported', locales('fr', 'de'), 'en'],
    ['English for an empty list', locales(), 'en'],
  ])('picks %s', (_case, list, expected) => {
    expect(resolveAppLanguage(list)).toBe(expected);
  });
});

describe('toNotificationLocale', () => {
  it.each([
    ['ko', 'ko'],
    ['en', 'en'],
    ['zh', 'en'],
  ] as const)('notifies %s in %s', (lang, locale) => {
    expect(toNotificationLocale(lang)).toBe(locale);
  });
});
