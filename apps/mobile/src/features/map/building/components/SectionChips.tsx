import { useCallback, useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { MagnifyingGlassIcon } from 'phosphor-react-native';
import { SdsSpacing, useT } from '@skkuverse/shared';
import { Chip, useSemanticColors } from '@skkuverse/sds';
import { SECTION_TITLE_KEYS, chipScrollX, type SectionId } from './building-sections.rules';

const SEARCH_KEY = 'search';

interface SectionChipsProps {
  sections: readonly SectionId[];
  /** WHY: null while no section has been measured, and then no chip is on. */
  activeId: SectionId | null;
  onSelect: (id: SectionId) => void;
  onSearch: () => void;
}

export function SectionChips({ sections, activeId, onSelect, onSearch }: SectionChipsProps) {
  const { t } = useT();
  const color = useSemanticColors();
  const scrollRef = useRef<ScrollView>(null);
  const frames = useRef(new Map<string, { x: number; width: number }>());
  const view = useRef({ x: 0, width: 0 });

  const onChipLayout = useCallback(
    (key: string) => (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      frames.current.set(key, { x, width });
    },
    [],
  );
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    view.current.width = event.nativeEvent.layout.width;
  }, []);
  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    view.current.x = event.nativeEvent.contentOffset.x;
  }, []);

  useEffect(() => {
    const frame = activeId === null ? undefined : frames.current.get(activeId);
    if (!frame) return;
    const x = chipScrollX(frame, view.current.x, view.current.width, SdsSpacing.x5);
    if (x !== null) scrollRef.current?.scrollTo({ x, animated: true });
  }, [activeId]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onLayout={onLayout}
      onScroll={onScroll}
      scrollEventThrottle={16}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      <Chip.Button size="small" onPress={onSearch} onLayout={onChipLayout(SEARCH_KEY)} accessibilityLabel={t('building.insideSearchOpen')}>
        <Chip.PrefixIcon>
          <MagnifyingGlassIcon size={14} color={color.fg.neutral} weight="bold" />
        </Chip.PrefixIcon>
        <Chip.Label>{t('search.title')}</Chip.Label>
      </Chip.Button>
      {sections.map((id) => (
        <Chip.Toggle
          key={id}
          size="small"
          checked={id === activeId}
          onPress={() => onSelect(id)}
          onLayout={onChipLayout(id)}
        >
          <Chip.Label>{t(SECTION_TITLE_KEYS[id])}</Chip.Label>
        </Chip.Toggle>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  content: {
    alignItems: 'center',
    gap: SdsSpacing.x2,
    paddingHorizontal: SdsSpacing.x5,
    paddingVertical: SdsSpacing.x2,
  },
});
