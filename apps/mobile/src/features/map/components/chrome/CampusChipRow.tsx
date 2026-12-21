import { ScrollView, StyleSheet } from 'react-native';
import { ArrowUpRightIcon, CaretRightIcon } from 'phosphor-react-native';
import { GlassChip, Tossface, useSemanticColors } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import type { ChipMark } from '../../chips.rules';
import type { MapChip } from '../../map-config.types';

interface CampusChipRowProps {
  chips: MapChip[];
  onPress: (chip: MapChip) => void;
  markOf?: (chip: MapChip) => ChipMark;
}

const MARK_SIZE = 12;

export function CampusChipRow({ chips, onPress, markOf }: CampusChipRowProps) {
  const color = useSemanticColors();
  if (!chips.length) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {chips.map((chip) => (
        <GlassChip
          key={chip.id}
          label={chip.label}
          icon={
            chip.icon ? <Tossface size={15} style={styles.emoji}>{chip.icon.emoji}</Tossface> : undefined
          }
          trailing={markIcon(markOf?.(chip) ?? null, color.fg.neutralSubtle)}
          onPress={() => onPress(chip)}
        />
      ))}
    </ScrollView>
  );
}

function markIcon(mark: ChipMark, tint: string) {
  switch (mark) {
    case 'leaves':
      return <ArrowUpRightIcon size={MARK_SIZE} color={tint} weight="bold" />;
    case 'moves':
      return <CaretRightIcon size={MARK_SIZE} color={tint} weight="bold" />;
    case null:
      return undefined;
  }
}

const styles = StyleSheet.create({
  scroll: {
    marginHorizontal: -SdsSpacing.x4,
    flexGrow: 0,
  },
  content: {
    paddingHorizontal: SdsSpacing.x4,
    alignItems: 'center',
    gap: SdsSpacing.x2,
  },
  emoji: {
    // eslint-disable-next-line sds/no-type-size-literal -- the emoji's line box; an emoji is not on the type scale
    lineHeight: 18,
  },
});
