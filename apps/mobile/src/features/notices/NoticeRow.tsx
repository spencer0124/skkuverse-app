import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { ListRow, Tossface, Txt, createThemedStyles } from '@skkuverse/sds';
import { buildThumbnailUrl } from './attachment.rules';
import { useNoticeListDate } from './useNoticeListDate';
import { HighlightedText } from './components/HighlightedText';
import { toListTitle } from './notices.rules';
import type { NoticeListItem } from './notices.types';

interface Props {
  item: NoticeListItem;
  onPress: (item: NoticeListItem) => void;
  /** WHY: null on a list of one board, where the tab already names it. */
  board?: string | null;
  emoji: string;
  highlightQuery?: string;
}

export function NoticeRow({ item, onPress, board, emoji, highlightQuery }: Props) {
  const styles = useStyles();
  const dateText = useNoticeListDate(item.date);
  const hasMeta = dateText.length > 0 || Boolean(board);
  const thumbnailUrl = useMemo(() => (item.image ? buildThumbnailUrl(item.image) : null), [item.image]);
  // WHY: the failure is stamped with the URL it was for, so a row that shows another notice starts clean.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const shownUrl = thumbnailUrl !== null && thumbnailUrl !== failedUrl ? thumbnailUrl : null;

  return (
    <ListRow
      card
      onPress={() => onPress(item)}
      style={styles.row}
      containerStyle={styles.container}
      right={
        <View style={styles.thumb} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.emoji}>
            <Tossface size={THUMB_EMOJI_SIZE}>{emoji}</Tossface>
          </View>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.desaturate]} />
          {shownUrl !== null ? (
            <Image
              source={shownUrl}
              style={[StyleSheet.absoluteFill, styles.image]}
              contentFit="cover"
              cachePolicy="memory-disk"
              recyclingKey={`${item.sourceId}/${item.articleNo}`}
              transition={THUMB_FADE_MS}
              onError={() => setFailedUrl(shownUrl)}
            />
          ) : null}
        </View>
      }
      contents={
        <View>
          <HighlightedText
            typography="t6"
            fontWeight="medium"
            color="neutral"
            numberOfLines={2}
            lineBreakStrategyIOS="hangul-word"
            text={toListTitle(item)}
            query={highlightQuery}
          />
          {hasMeta ? (
            <View style={styles.metaRow}>
              {board ? (
                <Txt typography="t3" color="neutralSubtle" numberOfLines={1} style={styles.board}>
                  {board}
                </Txt>
              ) : null}
              {/* WHY: a glyph takes the meta's fg role; it is hidden from the spoken label, which would read it as "bullet". */}
              {board && dateText ? (
                <Txt
                  typography="t3"
                  color="neutralSubtle"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={styles.dot}
                >
                  {'\u2022'}
                </Txt>
              ) : null}
              {dateText ? (
                <Txt typography="t3" color="neutralSubtle" numberOfLines={1} style={styles.date}>
                  {dateText}
                </Txt>
              ) : null}
            </View>
          ) : null}
        </View>
      }
    />
  );
}

const THUMB_SIZE = 72;
const THUMB_EMOJI_SIZE = 32;
const THUMB_FADE_MS = 150;

const useStyles = createThemedStyles(({ color }) => ({
  row: {
    backgroundColor: color.bg.layerDefault,
  },
  container: {
    paddingVertical: SdsSpacing.x3,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    marginLeft: SdsSpacing.x2,
    borderRadius: SdsRadius.r3,
    backgroundColor: color.bg.neutralWeak,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // WHY: the emoji is a stand-in for a missing photo, so it recedes behind the rows that have one.
  emoji: {
    opacity: 0.4,
  },
  // QUIRK(react-native): iOS draws `filter: grayscale` only behind the off-by-default SwiftUI filters flag, so a
  // grey layer in saturation blend takes the colour out of the emoji under it on both platforms.
  desaturate: {
    borderRadius: SdsRadius.r3,
    backgroundColor: color.bg.neutralWeak,
    mixBlendMode: 'saturation',
  },
  image: {
    borderRadius: SdsRadius.r3,
  },
  // EVIDENCE: the reference list's cards are all 96 tall; this gap keeps a two-line title and its meta within the 72pt thumbnail that sets it.
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SdsSpacing.x1,
  },
  board: {
    flexShrink: 1,
  },
  dot: {
    marginHorizontal: SdsSpacing.x1,
  },
  date: {
    flexShrink: 0,
  },
}));
