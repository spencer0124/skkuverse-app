import type { AppLanguage, TranslationKey } from '@skkuverse/shared';

type Tpl = (key: TranslationKey, ...args: (string | number)[]) => string;

interface ViewCountUnit {
  divisor: number;
  key: TranslationKey;
}

interface ViewCountScheme {
  unitsLargestFirst: readonly ViewCountUnit[];
  maxScaledWithDecimal: number;
}

const MYRIAD: ViewCountScheme = {
  unitsLargestFirst: [
    { divisor: 100_000_000, key: 'notices.viewsBigUnit' },
    { divisor: 10_000, key: 'notices.viewsUnit' },
  ],
  maxScaledWithDecimal: 100,
};

const THOUSANDS: ViewCountScheme = {
  unitsLargestFirst: [
    { divisor: 1_000_000, key: 'notices.viewsBigUnit' },
    { divisor: 1_000, key: 'notices.viewsUnit' },
  ],
  maxScaledWithDecimal: Number.POSITIVE_INFINITY,
};

const SCHEME_BY_LANGUAGE: Record<AppLanguage, ViewCountScheme> = { ko: MYRIAD, zh: MYRIAD, en: THOUSANDS };

function toGroupedDigits(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * WHY: rounds down, so the label never claims more than the board counted, and avoids
 * `Intl.NumberFormat` compact notation, which Hermes may lack.
 */
function toCompactNumber(views: number, scheme: ViewCountScheme, tpl: Tpl): string {
  const unit = scheme.unitsLargestFirst.find(({ divisor }) => views >= divisor);
  if (!unit) return toGroupedDigits(views);
  const tenths = Math.floor((views * 10) / unit.divisor);
  const whole = Math.floor(tenths / 10);
  const decimal = tenths % 10;
  const scaled =
    whole < scheme.maxScaledWithDecimal && decimal > 0 ? `${whole}.${decimal}` : toGroupedDigits(whole);
  return tpl(unit.key, scaled);
}

/** WHY: 0 is how the server says the board exposes no count, so it reads as unknown, never as no views. */
export function toViewCountText(views: number, lang: AppLanguage, tpl: Tpl): string | null {
  if (!Number.isFinite(views) || views < 1) return null;
  const count = Math.floor(views);
  return tpl(count === 1 ? 'notices.viewsOne' : 'notices.views', toCompactNumber(count, SCHEME_BY_LANGUAGE[lang], tpl));
}
