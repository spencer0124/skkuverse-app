export interface I18nText {
  ko: string;
  en: string;
  zh?: string;
}

export function parseI18nText(raw: unknown): I18nText | null {
  if (!raw || typeof raw !== 'object') return null;
  const t = raw as Record<string, unknown>;
  const ko = typeof t.ko === 'string' ? t.ko : '';
  if (ko === '') return null;
  const en = typeof t.en === 'string' && t.en !== '' ? t.en : ko;
  const zh = typeof t.zh === 'string' && t.zh !== '' ? t.zh : undefined;
  return zh ? { ko, en, zh } : { ko, en };
}
