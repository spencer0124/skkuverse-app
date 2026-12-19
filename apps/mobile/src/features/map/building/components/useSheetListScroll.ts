import { useCallback, useRef } from 'react';
import type { BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet';

/**
 * QUIRK(gorhom-bottom-sheet): below its top detent the sheet locks the list, so a scroll there goes through
 * `holdListAt`, which moves the list without moving the sheet. A sheet with no hold always scrolls.
 */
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
