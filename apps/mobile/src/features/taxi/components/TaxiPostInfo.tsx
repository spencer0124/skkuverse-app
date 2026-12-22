import { View } from 'react-native';
import { Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { MAX_PARTICIPANTS, TAXI_ROUTE_LABELS } from '../taxi.constants';
import { formatDepartRange } from '../taxi.rules';
import type { TaxiPost, TaxiStatus } from '../taxi.types';
import { TaxiStatusBadges } from './TaxiStatusBadges';

export function TaxiPostInfo({ post, status }: { post: TaxiPost; status: TaxiStatus }) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <TaxiStatusBadges status={status} />
      <Txt typography="t10" fontWeight="bold" color="neutral">
        {TAXI_ROUTE_LABELS[post.route]}
      </Txt>
      <Txt typography="t7" fontWeight="medium" color="neutral">
        {formatDepartRange(post.departFrom, post.departTo)}
      </Txt>
      <Txt typography="t6" color="neutralMuted">
        {`${post.place.label} · ${post.participantUids.length}/${MAX_PARTICIPANTS}명`}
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
