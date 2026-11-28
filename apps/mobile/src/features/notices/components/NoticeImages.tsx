import { useWindowDimensions, View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { createThemedStyles } from '@skkuverse/sds';
import { buildAttachmentUrl } from '../attachment.rules';
import type { NoticeBriefImage } from '../notice-brief.types';
import { RefererImage } from './RefererImage';

interface Props {
  images: NoticeBriefImage[];
  sourceUrl: string;
  onPress: () => void;
}

export function NoticeImages({ images, sourceUrl, onPress }: Props) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const containerWidth = width - SdsSpacing.gutter * 2;

  return (
    <View style={styles.wrap}>
      {images.map((image) =>
        image.kind === 'body' ? (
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
        ) : (
          <RefererImage
            key={image.url}
            uri={buildAttachmentUrl(image.url, sourceUrl, 'inline', image.name)}
            alt={image.name}
            containerWidth={containerWidth}
            sizing="fill"
            failure="hidden"
            onPress={onPress}
          />
        ),
      )}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  wrap: {
    paddingHorizontal: SdsSpacing.gutter,
  },
}));
