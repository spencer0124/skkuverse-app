import { useT } from '@skkuverse/shared';
import { useClock } from '@/platform/clock';
import { formatListDate, startOfNextLocalDay } from './notice-date.rules';

export function useNoticeListDate(date: string): string {
  const { tpl } = useT();
  const now = useClock(startOfNextLocalDay);
  return formatListDate(date, new Date(now), tpl);
}
