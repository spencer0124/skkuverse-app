import type { TranslationKey } from '../i18n/translations';
import { toEpochMs } from './epoch.rules';
import { KST_OFFSET_MS } from './kst.rules';

type Translate = (key: TranslationKey) => string;

const WEEKDAY_KEYS: readonly TranslationKey[] = [
  'day.sun',
  'day.mon',
  'day.tue',
  'day.wed',
  'day.thu',
  'day.fri',
  'day.sat',
];

function shiftedToKst(epochMs: number): Date {
  return new Date(epochMs + KST_OFFSET_MS);
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function formatKstTime(epochMs: number): string {
  const d = shiftedToKst(epochMs);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

export function formatKstDate(epochMs: number, t: Translate): string {
  const d = shiftedToKst(epochMs);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${t(WEEKDAY_KEYS[d.getUTCDay()])})`;
}

export function formatKstDateTime(epochMs: number, t: Translate): string {
  return `${formatKstDate(epochMs, t)} ${formatKstTime(epochMs)}`;
}

export function formatTimeWindow(
  w: { readonly startAt: string; readonly endAt: string | null; readonly label?: unknown },
  t: Translate,
): string | null {
  const start = toEpochMs(w.startAt);
  if (start === null) return null;
  if (w.endAt === null) return `${formatKstDateTime(start, t)}~`;
  const end = toEpochMs(w.endAt);
  if (end === null) return null;
  return `${formatKstDateTime(start, t)}~${formatKstTime(end)}`;
}
