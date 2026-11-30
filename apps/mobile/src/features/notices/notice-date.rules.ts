/**
 * WHY: every day here is a KST calendar day, derived from the epoch, so a phone set to another zone reads
 * "today" and "yesterday" as one in Seoul does. "Local" in the names means the notice's calendar, KST.
 */
import { KST_OFFSET_MS, type TranslationKey } from '@skkuverse/shared';

const MS_PER_DAY = 86_400_000;
const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const LAST_RELATIVE_DAY = 6;

/** WHY: arithmetic, not `kstDate`: an unparsable server date must come out NaN, not throw from `toISOString`. */
export function startOfLocalDay(d: Date): number {
  const t = d.getTime();
  return t - ((((t + KST_OFFSET_MS) % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY);
}

export function diffDays(fromStartMs: number, toStartMs: number): number {
  return Math.round((toStartMs - fromStartMs) / 86_400_000);
}

type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
type Tpl = (key: TranslationKey, ...args: (string | number)[]) => string;

function isMonth(month: number): month is Month {
  return Number.isInteger(month) && month >= 1 && month <= 12;
}

/** WHY: `Date.UTC` rolls "02-31" over to March, so a date counts only when its year, month and day survive unchanged. */
function parseDay(date: string): { year: number; month: Month; day: number; startMs: number } | null {
  const match = DAY_PATTERN.exec(date);
  if (match === null) return null;
  const [year, month, day] = [match[1], match[2], match[3]].map(Number);
  const noon = new Date(Date.UTC(year, month - 1, day, 12));
  const isReal =
    isMonth(month) && noon.getUTCFullYear() === year && noon.getUTCMonth() === month - 1 && noon.getUTCDate() === day;
  return isReal ? { year, month, day, startMs: startOfLocalDay(noon) } : null;
}

export function startOfNextLocalDay(nowMs: number): number {
  return startOfLocalDay(new Date(nowMs)) + MS_PER_DAY;
}

/**
 * CONTRACT(skkuverse-crawler): skkuverse-crawler/py/src/skkuverse_crawler/modules/notices/models.py
 * holds only a posting date, never a time, so the label counts days and never hours.
 */
export function formatListDate(date: string, now: Date, tpl: Tpl): string {
  const posted = parseDay(date);
  if (posted === null) return '';
  const daysAgo = diffDays(posted.startMs, startOfLocalDay(now));
  if (daysAgo === 0) return tpl('notices.relativeToday');
  if (daysAgo === 1) return tpl('notices.relativeYesterday');
  if (daysAgo > 1 && daysAgo <= LAST_RELATIVE_DAY) return tpl('notices.relativeDaysAgo', daysAgo);
  const monthName = tpl(`notices.schedule.month${posted.month}`);
  const thisYear = new Date(startOfLocalDay(now) + KST_OFFSET_MS).getUTCFullYear();
  return posted.year === thisYear
    ? tpl('notices.schedule.dayOfMonth', monthName, posted.day)
    : tpl('notices.dateWithYear', posted.year, posted.month, monthName, posted.day);
}

export function formatDisplayDate(date: string): string {
  return date.slice(2).replace(/-/g, '.');
}
