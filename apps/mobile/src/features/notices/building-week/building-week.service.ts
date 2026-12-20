import { router } from 'expo-router';

export function openBuildingWeekNotice(sourceId: string, articleNo: number): void {
  router.push({ pathname: '/notices/[sourceId]/[articleNo]', params: { sourceId, articleNo: String(articleNo) } });
}

export function openBuildingCalendar(skkuId: number, name: string): void {
  router.push({ pathname: '/map/building/[skkuId]/calendar', params: { skkuId: String(skkuId), name } });
}
