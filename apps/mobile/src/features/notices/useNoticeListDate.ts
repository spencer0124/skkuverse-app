import { useT } from '@skkuverse/shared';
import { useClock } from '@/platform/clock';
import { formatListDate, startOfNextKstDay } from './notice-date.rules';

export function useNoticeListDate(date: string): string {
  const { tpl } = useT();
  const now = useClock(startOfNextKstDay);
  return formatListDate(date, new Date(now), tpl);
}
