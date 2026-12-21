import { useCallback, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { SECTION_GAP, visibleSections, type SectionId, type SectionPresence } from './building-sections.rules';
import {
  activeSectionAt,
  bottomSpacerHeight,
  sectionScrollY,
  spyReduce,
  type SpyEvent,
  type SpyState,
} from './section-spy.rules';

const gapAbove = (index: number) => (index > 0 ? SECTION_GAP : 0);

export function useSectionSpy(
  { hasCalendar, onHsscMap, hasFloors, hasFacilities }: SectionPresence,
  scrollToY: (y: number) => void,
  trailing: number,
) {
  const sections = useMemo(
    () => visibleSections({ hasCalendar, onHsscMap, hasFloors, hasFacilities }),
    [hasCalendar, onHsscMap, hasFloors, hasFacilities],
  );
  const [spy, setSpy] = useState<SpyState>({ kind: 'following', section: 0 });
  const dispatch = useCallback((event: SpyEvent) => setSpy((state) => spyReduce(state, event)), []);
  const measured = useRef({ content: 0, viewport: 0, y: 0 });
  const tops = useRef(new Map<SectionId, number>());
  const [viewport, setViewport] = useState(0);
  const [heights, setHeights] = useState<Partial<Record<SectionId, number>>>({});

  const onScroll = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
      measured.current.y = contentOffset.y;
      const section = activeSectionAt(
        sections.map((id) => tops.current.get(id)),
        contentOffset.y,
        contentSize.height - layoutMeasurement.height,
      );
      if (section >= 0) dispatch({ type: 'spy', section, y: contentOffset.y });
    },
    [sections, dispatch],
  );
  const onScrollBeginDrag = useCallback(() => dispatch({ type: 'drag' }), [dispatch]);
  const onContentSizeChange = useCallback((_width: number, height: number) => {
    measured.current.content = height;
  }, []);
  const onViewportLayout = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    measured.current.viewport = height;
    setViewport(height);
  }, []);
  const onSectionLayout = useCallback(
    (id: SectionId) => (event: LayoutChangeEvent) => {
      const { y, height } = event.nativeEvent.layout;
      tops.current.set(id, y);
      if (height > 0) setHeights((prev) => (prev[id] === height ? prev : { ...prev, [id]: height }));
    },
    [],
  );

  const jumpTo = useCallback(
    (id: SectionId) => {
      const section = sections.indexOf(id);
      if (section < 0) return;
      const { content, viewport, y: fromY } = measured.current;
      const y = sectionScrollY((tops.current.get(id) ?? 0) + gapAbove(section), content, viewport);
      dispatch({ type: 'tap', section, y, fromY });
      scrollToY(y);
    },
    [sections, dispatch, scrollToY],
  );

  const lastId = sections[sections.length - 1];
  const lastHeight = (lastId && heights[lastId]) || 0;
  const bottomSpacer = bottomSpacerHeight(viewport, Math.max(0, lastHeight - gapAbove(sections.length - 1)), trailing);

  const activeId = sections[spy.section] ?? null;
  return {
    sections,
    activeId,
    bottomSpacer,
    jumpTo,
    onScroll,
    onScrollBeginDrag,
    onContentSizeChange,
    onViewportLayout,
    onSectionLayout,
  };
}
