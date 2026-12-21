import { XIcon } from 'phosphor-react-native';
import { SdsRadius, SdsSpacing, SdsTypeScale } from '@skkuverse/shared';
import { GlassSurface, Pressable, Tossface, Txt, useSemanticColors, createThemedStyles } from '@skkuverse/sds';
import type { MapChip } from '../../map-config.types';
import { CHIP_ROW_HEIGHT } from '../../map-layout.constants';

interface ActiveChipStripProps {
  chip: MapChip;
  onClear: () => void;
  clearLabel: string;
}

const CLEAR_SIZE = 18;
const MIN_TOUCH_TARGET = 44;
const CLEAR_HIT_SLOP = (MIN_TOUCH_TARGET - CLEAR_SIZE) / 2;

export function ActiveChipStrip({ chip, onClear, clearLabel }: ActiveChipStripProps) {
  const styles = useStyles();
  const color = useSemanticColors();
  return (
    <GlassSurface style={styles.strip}>
      {chip.icon ? <Tossface size={15} style={styles.emoji}>{chip.icon.emoji}</Tossface> : null}
      <Txt typography="t4" fontWeight="bold" numberOfLines={1} style={styles.label}>
        {chip.label}
      </Txt>
      <Pressable
        onPress={onClear}
        hitSlop={CLEAR_HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel={clearLabel}
        bg="neutralWeak"
        style={styles.clear}
      >
        <XIcon size={14} color={color.fg.neutralSubtle} weight="bold" />
      </Pressable>
    </GlassSurface>
  );
}

const LABEL_LINE_HEIGHT = SdsTypeScale.t4.lineHeight;

const useStyles = createThemedStyles(({ color }) => ({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x1_5,
    borderRadius: SdsRadius.full,
    overflow: 'hidden',
    paddingHorizontal: SdsSpacing.x3_5,
    paddingVertical: (CHIP_ROW_HEIGHT - LABEL_LINE_HEIGHT) / 2,
  },
  emoji: {
    lineHeight: LABEL_LINE_HEIGHT,
  },
  label: {
    flex: 1,
  },
  clear: {
    width: CLEAR_SIZE,
    height: CLEAR_SIZE,
    borderRadius: CLEAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
