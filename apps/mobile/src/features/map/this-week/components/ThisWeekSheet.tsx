import { useCallback, useRef } from 'react';
import type { BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet';
import { Sheet, TextButton, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { useScrollToTopOnRetap } from '@/components/useScrollToTopOnRetap';
import { BuildingWeekList } from '@/features/notices/building-week/BuildingWeekList';
import { useThisWeek } from '../useThisWeek';

export function ThisWeekSheet() {
  const styles = useStyles();
  const vm = useThisWeek();

  // WHY: a re-tap on the map tab at its root scrolls to top and leaves the sheet at its level (ADR 0023 d3).
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const scrollToTop = useCallback(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), []);
  useScrollToTopOnRetap('campus', scrollToTop);

  return (
    <Sheet.ScrollView ref={scrollRef} style={styles.sheet} contentContainerStyle={{ paddingBottom: vm.bottomPadding }}>
      <BuildingWeekList campus={vm.campus} onOpenBuilding={vm.onOpenBuilding} />
      <TextButton typography="t4" fontWeight="medium" color="neutralMuted" variant="arrow" onPress={vm.onMore} style={styles.more}>
        {vm.moreLabel}
      </TextButton>
    </Sheet.ScrollView>
  );
}

const useStyles = createThemedStyles(() => ({
  sheet: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  // WHY: a 44pt target around one line of t4 (A11Y-04).
  more: {
    alignSelf: 'center',
    paddingVertical: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x4,
  },
}));
