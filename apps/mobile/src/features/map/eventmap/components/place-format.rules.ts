import {
  formatKstDateTime,
  formatTimeWindow,
  pickI18nText,
  type AppLanguage,
  type BgColorName,
  type FgColorName,
  type TranslationKey,
} from '@skkuverse/shared';
import { currentOpenRun, isOpenNow, nextOpeningAfter } from '../../opening-hours.rules';
import type { OpeningWindow } from '../../overlay.types';

export type Openness = 'open' | 'upcoming' | 'closed';

export const STATUS_LABEL: Record<Openness, TranslationKey> = {
  open: 'eventmap.status.open',
  upcoming: 'eventmap.status.upcoming',
  closed: 'eventmap.status.closed',
};

export const STATUS_ROLES: Record<Openness, { color: FgColorName; backgroundColor: BgColorName }> = {
  open: { color: 'brand', backgroundColor: 'neutralWeak' },
  upcoming: { color: 'neutralMuted', backgroundColor: 'neutralWeak' },
  closed: { color: 'neutralSubtle', backgroundColor: 'neutralWeak' },
};

export function isAlwaysOpen(hours: readonly OpeningWindow[]): boolean {
  return hours.length === 0;
}

export function opennessOf(hours: readonly OpeningWindow[], now: number): Openness {
  if (isAlwaysOpen(hours) || isOpenNow(hours, now)) return 'open';
  return nextOpeningAfter(hours, now) === null ? 'closed' : 'upcoming';
}

export function formatHours(
  hours: readonly OpeningWindow[],
  t: (key: TranslationKey) => string,
  lang: AppLanguage,
  always: string,
): string {
  if (isAlwaysOpen(hours)) return always;
  return formatHoursLines(hours, t, lang).join(', ');
}

export function formatHoursLines(
  hours: readonly OpeningWindow[],
  t: (key: TranslationKey) => string,
  lang: AppLanguage,
): string[] {
  return hours.flatMap((w) => {
    const time = formatTimeWindow(w, t);
    if (time === null) return [];
    return w.label ? `${pickI18nText(w.label, lang)} · ${time}` : time;
  });
}

export function statusLineOf(
  hours: readonly OpeningWindow[],
  now: number,
  t: (key: TranslationKey) => string,
  tpl: (key: TranslationKey, ...args: (string | number)[]) => string,
): { text: string; color: FgColorName } {
  if (isAlwaysOpen(hours)) return { text: t('eventmap.hours.always'), color: 'brand' };

  const run = currentOpenRun(hours, now);
  if (run) {
    return {
      text:
        run.until === null
          ? t('eventmap.status.openNoEnd')
          : tpl('eventmap.status.openUntil', formatKstDateTime(run.until, t)),
      color: 'brand',
    };
  }

  const next = nextOpeningAfter(hours, now);
  if (next !== null) {
    return {
      text: tpl('eventmap.status.opensAt', formatKstDateTime(next, t)),
      color: 'neutralMuted',
    };
  }
  return { text: t('eventmap.status.closed'), color: 'neutralSubtle' };
}
