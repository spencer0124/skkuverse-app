import { Stack } from 'expo-router';
import { HomeScreen } from '@/features/home/HomeScreen';
import { useHomeHeaderOptions } from '@/features/home/useHomeHeaderOptions';

export default function HomeTab() {
  const headerOptions = useHomeHeaderOptions();

  return (
    <>
      <Stack.Screen options={headerOptions} />
      <HomeScreen />
    </>
  );
}
