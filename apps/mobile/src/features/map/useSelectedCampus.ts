import type { Campus } from '@skkuverse/shared';
import { useMapStore } from './map.store';

export function useSelectedCampus(): Campus {
  return useMapStore((s) => s.selectedCampus);
}
