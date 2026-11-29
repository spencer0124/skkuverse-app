import { useWindowDimensions, View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { createThemedStyles } from '@skkuverse/sds';
import type { MarkdownImage } from '../markdown-image.rules';
import { RefererImage } from './RefererImage';

interface Props {
  images: MarkdownImage[];
  sourceUrl: string;
  onPress: () => void;
}

export function NoticeImages({ images, sourceUrl, onPress }: Props) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const containerWidth = width - SdsSpacing.gutter * 2;

  return (
    <View style={styles.wrap}>
      {images.map((image) => (
        <RefererImage
          key={image.url}
          uri={image.url}
          alt={image.alt}
          containerWidth={containerWidth}
          referer={sourceUrl}
          hintWidth={image.hintWidth ?? undefined}
          hintHeight={image.hintHeight ?? undefined}
          sizing="fill"
          failure="hidden"
          onPress={onPress}
        />
      ))}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  wrap: {
    paddingHorizontal: SdsSpacing.gutter,
  },
}));
