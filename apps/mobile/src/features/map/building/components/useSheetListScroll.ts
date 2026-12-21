import { useCallback, useRef } from 'react';
import type { BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet';

// @gorhom/bottom-sheet locks the list below the top detent and scrolls it back to its lock position.
export function useSheetListScroll(listScrolls: boolean, holdListAt: ((y: number) => void) | undefined) {
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const scrollToY = useCallback(
    (y: number) => {
      if (listScrolls || holdListAt === undefined) scrollRef.current?.scrollTo({ y, animated: true });
      else holdListAt(y);
    },
    [listScrolls, holdListAt],
  );
  return { scrollRef, scrollToY };
}
