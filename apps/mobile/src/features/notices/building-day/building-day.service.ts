import { router } from 'expo-router';

export function openBuildingDayNotice(sourceId: string, articleNo: number): void {
  router.push({ pathname: '/notices/[sourceId]/[articleNo]', params: { sourceId, articleNo: String(articleNo) } });
}
