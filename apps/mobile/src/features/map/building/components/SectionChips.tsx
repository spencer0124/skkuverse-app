import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { MagnifyingGlassIcon } from 'phosphor-react-native';
import { SdsRadius, SdsSpacing, useT } from '@skkuverse/shared';
import { Pressable, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { SECTION_TITLE_KEYS, chipScrollX, type SectionId } from './building-sections.rules';

const SEARCH_KEY = 'search';

interface SectionChipsProps {
  sections: readonly SectionId[];
  /** WHY: null while no section has been measured, and then no chip is on. */
  activeId: SectionId | null;
  onSelect: (id: SectionId) => void;
  onSearch: () => void;
}

// eslint-disable-next-line sds/no-handbuilt-part -- Chip has no inverted tone; the owner asked for the shuttle day picker's fill, and its plain unselected state has no Chip variant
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
      <AnchorChip
        selected={false}
        onPress={onSearch}
        onLayout={onChipLayout(SEARCH_KEY)}
        accessibilityLabel={t('building.insideSearchOpen')}
        icon={<MagnifyingGlassIcon size={14} color={color.fg.neutral} weight="bold" />}
        label={t('search.title')}
      />
      {sections.map((id) => (
        <AnchorChip
          key={id}
          selected={id === activeId}
          onPress={() => onSelect(id)}
          onLayout={onChipLayout(id)}
          label={t(SECTION_TITLE_KEYS[id])}
        />
      ))}
    </ScrollView>
  );
}

interface AnchorChipProps {
  selected: boolean;
  label: string;
  icon?: ReactNode;
  accessibilityLabel?: string;
  onPress: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

// WHY: the shuttle schedule's day picker is the reference look, so the two controls read as one.
// eslint-disable-next-line sds/no-handbuilt-part -- Chip has no inverted tone; the owner asked for the shuttle day picker's fill, and its plain unselected state has no Chip variant
function AnchorChip({ selected, label, icon, accessibilityLabel, onPress, onLayout }: AnchorChipProps) {
  const outline = useOutlineStyles();
  return (
    <Pressable
      bg={selected ? 'neutralInverted' : 'transparent'}
      feedback="scale"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
      style={[styles.chip, selected ? outline.on : outline.off]}
      onPress={onPress}
      onLayout={onLayout}
    >
      {icon}
      <Txt typography="t4" fontWeight="medium" color={selected ? 'neutralInverted' : 'neutral'}>
        {label}
      </Txt>
    </Pressable>
  );
}

const useOutlineStyles = createThemedStyles(({ color }) => ({
  // WHY: the outline of Chip's own outlineWeak pill; the filled chip takes the same width in the fill's own role so the row does not jump.
  on: { borderColor: color.stroke.neutralContrast },
  off: { borderColor: color.stroke.neutralMuted },
}));

const styles = StyleSheet.create({
  chip: {
    height: 32,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SdsSpacing.x1,
    paddingHorizontal: SdsSpacing.x3,
    borderRadius: SdsRadius.full,
    borderWidth: 1,
  },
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
