import { Fragment } from 'react';
import { View } from 'react-native';
import { SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { ListRow, Tossface, Txt, createThemedStyles } from '@skkuverse/sds';
import { TAXI_STATUS_LABELS } from '../taxi.constants';
import { decideStatusKind, decideTaxiStatus, formatDepartAt, toHeadcount, toPlaceText } from '../taxi.rules';
import type { TaxiPost } from '../taxi.types';

interface Props {
  post: TaxiPost;
  now: number;
  onPress: (postId: string) => void;
}

export function TaxiPostRow({ post, now, onPress }: Props) {
  const styles = useStyles();
  const kind = decideStatusKind(decideTaxiStatus(post, now));
  const status = { recruiting: toHeadcount(post), complete: TAXI_STATUS_LABELS.complete, past: null }[kind];
  const meta = [post.authorTag, formatDepartAt(post.departAt), status].filter((item) => item !== null && item !== '');
  return (
    <ListRow
      card
      onPress={() => onPress(post.id)}
      accessibilityRole="button"
      style={styles.row}
      containerStyle={styles.container}
      right={
        <View style={styles.thumb} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Tossface size={THUMB_EMOJI_SIZE}>🚕</Tossface>
        </View>
      }
      contents={
        <View>
          <Txt
            typography="t6"
            fontWeight="medium"
            color={kind === 'past' ? 'neutralMuted' : 'neutral'}
            numberOfLines={2}
            lineBreakStrategyIOS="hangul-word"
          >
            {`${toPlaceText(post.from)} → ${toPlaceText(post.to)}`}
          </Txt>
          <View style={styles.metaRow}>
            {meta.map((item, index) => (
              <Fragment key={index}>
                {index > 0 ? (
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
                <Txt typography="t3" color="neutralSubtle" numberOfLines={1} style={index === 0 ? styles.shrinks : styles.keeps}>
                  {item}
                </Txt>
              </Fragment>
            ))}
          </View>
        </View>
      }
    />
  );
}

const THUMB_SIZE = 72;
const THUMB_EMOJI_SIZE = 32;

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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SdsSpacing.x1,
  },
  dot: {
    marginHorizontal: SdsSpacing.x1,
  },
  shrinks: {
    flexShrink: 1,
  },
  keeps: {
    flexShrink: 0,
  },
}));
