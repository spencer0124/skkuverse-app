import { View } from 'react-native';
import { Tossface, createThemedStyles } from '@skkuverse/sds';

const CORNER_RADIUS_RATIO = 0.22;
const GLYPH_SIZE_RATIO = 0.72;
const GLYPH_LINE_HEIGHT_RATIO = 0.95;

export function MiniAppEmojiLogo({
  emoji,
  size,
}: {
  emoji: string;
  size: number;
}) {
  const styles = useStyles();
  return (
    <View
      style={[
        styles.box,
        { width: size, height: size, borderRadius: size * CORNER_RADIUS_RATIO },
      ]}
      accessible={false}
    >
      <Tossface
        size={Math.round(size * GLYPH_SIZE_RATIO)}
        style={[styles.emoji, { lineHeight: Math.round(size * GLYPH_LINE_HEIGHT_RATIO) }]}
      >
        {emoji}
      </Tossface>
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  box: {
    backgroundColor: color.bg.neutralWeak,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  emoji: {
    textAlign: 'center',
    includeFontPadding: false,
  },
}));
