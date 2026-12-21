import { useCallback, useRef } from 'react';
import type { BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet';
import { Sheet, createThemedStyles } from '@skkuverse/sds';
import { useScrollToTopOnRetap } from '@/components/useScrollToTopOnRetap';
import { BuildingWeekList } from '@/features/notices/building-week/BuildingWeekList';
import { useThisWeek } from '../useThisWeek';

export function ThisWeekSheet() {
  const styles = useStyles();
  const vm = useThisWeek();

  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const scrollToTop = useCallback(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), []);
  useScrollToTopOnRetap('campus', scrollToTop);

  return (
    <Sheet.ScrollView ref={scrollRef} style={styles.sheet} contentContainerStyle={{ paddingBottom: vm.bottomPadding }}>
      <BuildingWeekList campus={vm.campus} onOpenBuilding={vm.onOpenBuilding} />
    </Sheet.ScrollView>
  );
}

const useStyles = createThemedStyles(() => ({
  sheet: {
    flex: 1,
    backgroundColor: 'transparent',
  },
}));
