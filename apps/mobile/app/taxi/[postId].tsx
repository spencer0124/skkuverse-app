import { useLocalSearchParams } from 'expo-router';
import { TaxiPostScreen } from '@/features/taxi/TaxiPostScreen';

export default function TaxiPostRoute() {
  const { postId, to } = useLocalSearchParams<{ postId: string; to?: string }>();
  return <TaxiPostScreen postId={typeof postId === 'string' ? postId : undefined} opensAtComments={to === 'comments'} />;
}
