import { useLocalSearchParams } from 'expo-router';
import { BuildingCalendarScreen } from '@/features/notices/building-week/BuildingCalendarScreen';

export default function BuildingCalendarRoute() {
  const { skkuId, name } = useLocalSearchParams<{ skkuId: string; name?: string }>();
  return <BuildingCalendarScreen skkuId={Number(skkuId)} name={name ?? ''} />;
}
