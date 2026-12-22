import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Button, ListRow, Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { decideStatusKind, formatDepartAt, toHeadcount, toPlaceText } from '../taxi.rules';
import type { TaxiPost, TaxiStatus } from '../taxi.types';
import { TaxiStatusBadge } from './TaxiStatusBadge';

interface Props {
  post: TaxiPost;
  status: TaxiStatus;
  onToggleClosed?: () => void;
  busy: boolean;
}

export function TaxiPostInfo({ post, status, onToggleClosed, busy }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <View style={styles.head}>
        <TaxiStatusBadge kind={decideStatusKind(status)} />
        <Txt typography="t9" fontWeight="bold" color="neutral" numberOfLines={2} lineBreakStrategyIOS="hangul-word">
          {`${toPlaceText(post.from)} → ${toPlaceText(post.to)}`}
        </Txt>
      </View>
      <FactRow label="출발" value={formatDepartAt(post.departAt)} />
      <FactRow
        label="인원"
        value={toHeadcount(post)}
        action={
          onToggleClosed ? (
            <Button tone="neutral" variant="weak" size="xsmall" loading={busy} onPress={onToggleClosed}>
              {post.closedByAuthor ? '다시 모집하기' : '마감하기'}
            </Button>
          ) : undefined
        }
      />
      <FactRow label="작성자" value={post.authorTag} />
      {post.note !== '' ? <FactRow label="특이사항" value={post.note} wraps /> : null}
    </View>
  );
}

function FactRow({ label, value, wraps = false, action }: { label: string; value: string; wraps?: boolean; action?: ReactNode }) {
  return (
    <ListRow
      horizontalPadding={0}
      verticalPadding="xsmall"
      leftAlignment={wraps ? 'top' : 'center'}
      left={<ListRow.LeftText>{label}</ListRow.LeftText>}
      contents={<ListRow.Texts layout="1RowTypeA" top={value} />}
      right={action}
    />
  );
}

const useStyles = createThemedStyles(() => ({
  container: {
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x4,
    paddingBottom: SdsSpacing.x2,
  },
  head: {
    gap: SdsSpacing.x2,
    paddingBottom: SdsSpacing.x3,
    alignItems: 'flex-start',
  },
}));
