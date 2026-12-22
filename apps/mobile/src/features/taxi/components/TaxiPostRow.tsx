import { ListRow, Txt } from '@skkuverse/sds';
import { decideStatusKind, decideTaxiStatus, formatDepartAt, toHeadcount, toPlaceText } from '../taxi.rules';
import type { TaxiPost } from '../taxi.types';
import { TaxiStatusBadge } from './TaxiStatusBadge';

interface Props {
  post: TaxiPost;
  now: number;
  onPress: (postId: string) => void;
}

export function TaxiPostRow({ post, now, onPress }: Props) {
  const kind = decideStatusKind(decideTaxiStatus(post, now));
  const right = {
    recruiting: (
      <Txt typography="t5" fontWeight="medium" color="neutralMuted">
        {toHeadcount(post)}
      </Txt>
    ),
    complete: <TaxiStatusBadge kind="complete" />,
    past: null,
  }[kind];
  return (
    <ListRow
      onPress={() => onPress(post.id)}
      accessibilityRole="button"
      verticalPadding="small"
      contents={
        <ListRow.Texts
          layout="2RowTypeB"
          top={`${toPlaceText(post.from)} → ${toPlaceText(post.to)}`}
          topProps={{ numberOfLines: 1, ...(kind === 'past' && { color: 'neutralSubtle' }) }}
          bottom={formatDepartAt(post.departAt)}
          bottomProps={{ numberOfLines: 1 }}
        />
      }
      right={right}
    />
  );
}
