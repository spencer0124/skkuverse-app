import { useMapNavStore } from './map.store';

export function useMapNavigation() {
  return useMapNavStore((s) => s.setPendingNavPayload);
}
