import { useCallback, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { SectionId } from './building-sections.rules';
import {
  activeSectionAt,
  collapseProgress,
  sectionScrollY,
  spyReduce,
  type SpyEvent,
  type SpyState,
} from './section-spy.rules';

/** WHY: the header reaches its compact size after the list has scrolled this far. */
const HEADER_COLLAPSE_DISTANCE = 40;

/**
 * WHY: which section the list reads, from the tops each section reports, so a chip can show it and a tap can scroll to
 * it. `sections` must keep one identity until it changes.
 */
export function useSectionSpy(sections: readonly SectionId[], scrollToY: (y: number) => void, collapse: SharedValue<number>) {
  const [spy, setSpy] = useState<SpyState>({ kind: 'following', section: 0 });
  const dispatch = useCallback((event: SpyEvent) => setSpy((state) => spyReduce(state, event)), []);
  const measured = useRef({ content: 0, viewport: 0, y: 0 });
  const tops = useRef(new Map<SectionId, number>());

  const onScroll = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
      measured.current.y = contentOffset.y;
      collapse.set(collapseProgress(contentOffset.y, HEADER_COLLAPSE_DISTANCE));
      const section = activeSectionAt(
        sections.map((id) => tops.current.get(id) ?? Infinity),
        contentOffset.y,
        contentSize.height - layoutMeasurement.height,
      );
      if (section >= 0) dispatch({ type: 'spy', section, y: contentOffset.y });
    },
    [sections, collapse, dispatch],
  );
  const onScrollBeginDrag = useCallback(() => dispatch({ type: 'drag' }), [dispatch]);
  const onContentSizeChange = useCallback((_width: number, height: number) => {
    measured.current.content = height;
  }, []);
  const onViewportLayout = useCallback((event: LayoutChangeEvent) => {
    measured.current.viewport = event.nativeEvent.layout.height;
  }, []);
  const onSectionLayout = useCallback(
    (id: SectionId) => (event: LayoutChangeEvent) => {
      tops.current.set(id, event.nativeEvent.layout.y);
    },
    [],
  );

  const jumpTo = useCallback(
    (id: SectionId) => {
      const section = sections.indexOf(id);
      if (section < 0) return;
      const { content, viewport, y: fromY } = measured.current;
      const y = sectionScrollY(tops.current.get(id) ?? 0, content, viewport);
      dispatch({ type: 'tap', section, y, fromY });
      scrollToY(y);
    },
    [sections, dispatch, scrollToY],
  );

  const activeId = sections[spy.section] ?? null;
  return { activeId, jumpTo, onScroll, onScrollBeginDrag, onContentSizeChange, onViewportLayout, onSectionLayout };
}
