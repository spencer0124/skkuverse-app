import { useT } from '@skkuverse/shared';
import { useClock } from '@/platform/clock';
import { formatListDate, startOfNextLocalDay } from './notice-date.rules';

/** WHY: ticks at each KST midnight and on return to the foreground, so "Today" never outlives its day on a row left mounted. */
export function useNoticeListDate(date: string): string {
  const { tpl } = useT();
  const now = useClock(startOfNextLocalDay);
  return formatListDate(date, new Date(now), tpl);
}
