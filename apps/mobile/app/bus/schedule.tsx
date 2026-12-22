import { useLocalSearchParams } from 'expo-router';
import { ScheduleScreen } from '@/features/transit/schedule/ScheduleScreen';

export default function ScheduleRoute() {
  const { groupId, serviceId: serviceParam, date: dateParam, source } = useLocalSearchParams<{
    groupId: string;
    serviceId?: string;
    date?: string;
    source?: string;
  }>();
  return (
    <ScheduleScreen groupId={groupId} serviceParam={serviceParam} dateParam={dateParam} source={source} />
  );
}
