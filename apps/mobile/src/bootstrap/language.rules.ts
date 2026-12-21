import { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, type AppLanguage } from '@skkuverse/shared';

export function resolveAppLanguage(locales: readonly { languageCode: string | null }[]): AppLanguage {
  const supported = SUPPORTED_LANGUAGES as readonly string[];
  for (const locale of locales) {
    const code = locale.languageCode;
    if (code && supported.includes(code)) {
      return code as AppLanguage;
    }
  }
  return DEFAULT_LANGUAGE;
}

export function toNotificationLocale(lang: AppLanguage): 'ko' | 'en' {
  return lang === 'ko' ? 'ko' : 'en';
}
