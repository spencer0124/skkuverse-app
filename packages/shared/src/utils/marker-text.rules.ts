import cliTruncate from 'cli-truncate';
import stringWidth from 'string-width';
import wrapAnsi from 'wrap-ansi';

import type { AppLanguage } from '../store/settings';
import type { I18nText } from './i18n-text.rules';

export function pickI18nText(text: I18nText, lang: AppLanguage): string {
  if (lang === 'en') return text.en || text.ko;
  if (lang === 'zh') return text.zh || text.ko;
  return text.ko;
}

const WIDE = /[ᄀ-ᇿ　-〿぀-ヿ㄰-㆏㐀-䶿一-鿿가-힣＀-￯]/;

/** The native Naver Map caption wraps only at whitespace, and many Korean names have none. */
export function wrapMarkerLabel(text: string, cols: number, maxLines: number): string {
  if (!text || cols < 1 || maxLines < 1) return text;
  // The SDK hashes the caption object into `caption.key` and short-circuits on it,
  // so return the identical string, not a rebuilt equal one.
  if (stringWidth(text) <= cols) return text;

  const lines = wrapAnsi(text, cols, { hard: false, trim: true })
    .split('\n')
    .flatMap((line) =>
      stringWidth(line) > cols && WIDE.test(line)
        ? wrapAnsi(line, cols, { hard: true, trim: true }).split('\n')
        : [line],
    );

  if (lines.length <= maxLines) return lines.join('\n');

  const head = lines.slice(0, maxLines - 1);
  const tail = cliTruncate(lines.slice(maxLines - 1).join(' '), cols);
  return [...head, tail].join('\n');
}

export function markerLabelColumns(text: string): number {
  return Math.max(0, ...text.split('\n').map((line) => stringWidth(line)));
}
