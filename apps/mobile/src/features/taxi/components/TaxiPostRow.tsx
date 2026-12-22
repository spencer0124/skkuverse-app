import { Fragment } from 'react';
import { View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { ListRow, Txt, createThemedStyles } from '@skkuverse/sds';
import { TAXI_STATUS_LABELS } from '../taxi.constants';
import { decideStatusKind, decideTaxiStatus, formatDepartAt, toPlaceText } from '../taxi.rules';
import type { TaxiPost } from '../taxi.types';
import { TaxiSeatGrid } from './TaxiSeatGrid';

interface Props {
  post: TaxiPost;
  now: number;
  onPress: (postId: string) => void;
}

export function TaxiPostRow({ post, now, onPress }: Props) {
  const styles = useStyles();
  const kind = decideStatusKind(decideTaxiStatus(post, now));
  const departAt = formatDepartAt(post.departAt);
  const meta = kind === 'complete' ? [departAt, TAXI_STATUS_LABELS.complete] : [departAt];
  return (
    <ListRow
      card
      onPress={() => onPress(post.id)}
      accessibilityRole="button"
      style={styles.row}
      containerStyle={styles.container}
      right={<TaxiSeatGrid participantCount={post.participantUids.length} muted={kind === 'past'} />}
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
          <Txt typography="t3" color="neutralSubtle" numberOfLines={1}>
            {post.authorTag}
          </Txt>
        </View>
      }
    />
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  row: {
    backgroundColor: color.bg.layerDefault,
  },
  container: {
    paddingVertical: SdsSpacing.x3,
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
