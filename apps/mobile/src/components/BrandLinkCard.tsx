import { View } from 'react-native';
import { CaretRightIcon } from 'phosphor-react-native';
import { SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { Pressable, Tossface, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';

interface BrandLinkCardProps {
  emoji: string;
  caption: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}

export function BrandLinkCard({ emoji, caption, title, subtitle, onPress }: BrandLinkCardProps) {
  const styles = useStyles();
  const color = useSemanticColors();

  return (
    <Pressable bg="brandWeak" style={styles.card} onPress={onPress}>
      <Tossface size={28}>{emoji}</Tossface>
      <View style={styles.text}>
        <Txt typography="t2" fontWeight="bold" color="brand">
          {caption}
        </Txt>
        <Txt typography="t4" fontWeight="bold" color="brandContrast">
          {title}
        </Txt>
        <Txt typography="t3" color="brandContrast">
          {subtitle}
        </Txt>
      </View>
      <CaretRightIcon size={18} color={color.fg.brand} />
    </Pressable>
  );
}

const useStyles = createThemedStyles(() => ({
  card: {
    borderRadius: SdsRadius.r3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x4,
    paddingVertical: SdsSpacing.x3_5,
  },
  text: {
    flex: 1,
    gap: SdsSpacing.x0_5,
  },
}));
