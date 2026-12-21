import { useBottomSheetInternal } from '@gorhom/bottom-sheet';
import type { SharedValue } from 'react-native-reanimated';

export interface SheetMotion {
  animatedPosition: SharedValue<number>;
  animatedIndex: SharedValue<number>;
}

// gorhom's internal provider resolves only below the sheet, so call this there.
export function useSheetMotion(): SheetMotion {
  const { animatedPosition, animatedIndex } = useBottomSheetInternal();
  return { animatedPosition, animatedIndex };
}
