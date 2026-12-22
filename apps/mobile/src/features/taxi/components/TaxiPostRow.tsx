import { ListRow } from '@skkuverse/sds';
import { MAX_PARTICIPANTS, TAXI_ROUTE_LABELS } from '../taxi.constants';
import { decideTaxiStatus, formatDepartRange } from '../taxi.rules';
import type { TaxiPost } from '../taxi.types';
import { TaxiStatusBadges } from './TaxiStatusBadges';

interface Props {
  post: TaxiPost;
  now: number;
  onPress: (postId: string) => void;
}

export function TaxiPostRow({ post, now, onPress }: Props) {
  const status = decideTaxiStatus(post, now);
  return (
    <ListRow
      onPress={() => onPress(post.id)}
      accessibilityRole="button"
      verticalPadding="small"
      contents={
        <ListRow.Texts
          layout="3RowTypeB"
          top={TAXI_ROUTE_LABELS[post.route]}
          middle={formatDepartRange(post.departFrom, post.departTo)}
          middleProps={{ numberOfLines: 1 }}
          bottom={`${post.place.label} · ${post.participantUids.length}/${MAX_PARTICIPANTS}명`}
          bottomProps={{ numberOfLines: 1 }}
        />
      }
      right={<TaxiStatusBadges status={status} />}
      rightAlignment="top"
    />
  );
}
