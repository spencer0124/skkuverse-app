import { View } from 'react-native';
import { Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { decideStatusKind, formatDepartAt, toHeadcount, toPlaceText } from '../taxi.rules';
import type { TaxiPost, TaxiStatus } from '../taxi.types';
import { TaxiStatusBadge } from './TaxiStatusBadge';

export function TaxiPostInfo({ post, status }: { post: TaxiPost; status: TaxiStatus }) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <TaxiStatusBadge kind={decideStatusKind(status)} />
      <Txt typography="t10" fontWeight="bold" color="neutral">
        {`${toPlaceText(post.from)} → ${toPlaceText(post.to)}`}
      </Txt>
      <Txt typography="t7" fontWeight="medium" color="neutral">
        {formatDepartAt(post.departAt)}
      </Txt>
      <Txt typography="t6" color="neutralMuted">
        {toHeadcount(post)}
      </Txt>
      {post.note !== '' ? (
        <Txt typography="t6" color="neutralMuted">
          {post.note}
        </Txt>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  container: {
    gap: SdsSpacing.x1_5,
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x4,
    paddingBottom: SdsSpacing.x3,
    alignItems: 'flex-start',
  },
}));
