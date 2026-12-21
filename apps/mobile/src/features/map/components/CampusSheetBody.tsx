import { useCallback, useRef, type ComponentProps } from 'react';
import type { BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet';
import { SdsSpacing } from '@skkuverse/shared';
import { Sheet, createThemedStyles } from '@skkuverse/sds';
import { useScrollToTopOnRetap } from '@/components/useScrollToTopOnRetap';
import { SduiSectionList } from '../campus-sheet/SduiSectionList';

interface CampusSheetBodyProps {
  sections: ComponentProps<typeof SduiSectionList>['sections'];
  bottomPadding: number;
}

export function CampusSheetBody({ sections, bottomPadding }: CampusSheetBodyProps) {
  const styles = useStyles();

  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const scrollToTop = useCallback(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), []);
  useScrollToTopOnRetap('campus', scrollToTop);

  return (
    <Sheet.ScrollView
      ref={scrollRef}
      style={styles.sheetContent}
      contentContainerStyle={[styles.sheetFeed, { paddingBottom: bottomPadding }]}
    >
      <SduiSectionList sections={sections} />
    </Sheet.ScrollView>
  );
}

const useStyles = createThemedStyles(() => ({
  sheetContent: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  sheetFeed: {
    paddingHorizontal: SdsSpacing.x4,
    paddingTop: SdsSpacing.x2,
  },
}));
