import { useSegments } from 'expo-router';
import type { TabRoute } from '@skkuverse/shared';
import { tabRouteOfSegments } from './tabs.rules';

export function useTabSegments(): { segments: string[]; tabRoute: TabRoute | null } {
  const segments: string[] = useSegments();
  return { segments, tabRoute: tabRouteOfSegments(segments) };
}
