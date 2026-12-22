import { View } from 'react-native';
import { ListRow, Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { decideStatusKind, formatDepartAt, toHeadcount, toPlaceText } from '../taxi.rules';
import type { TaxiPost, TaxiStatus } from '../taxi.types';
import { TaxiStatusBadge } from './TaxiStatusBadge';

export function TaxiPostInfo({ post, status }: { post: TaxiPost; status: TaxiStatus }) {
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
      <FactRow label="인원" value={toHeadcount(post)} />
      <FactRow label="작성자" value={post.authorTag} />
      {post.note !== '' ? <FactRow label="특이사항" value={post.note} wraps /> : null}
    </View>
  );
}

function FactRow({ label, value, wraps = false }: { label: string; value: string; wraps?: boolean }) {
  return (
    <ListRow
      horizontalPadding={0}
      verticalPadding="xsmall"
      leftAlignment={wraps ? 'top' : 'center'}
      left={<ListRow.LeftText>{label}</ListRow.LeftText>}
      contents={<ListRow.Texts layout="1RowTypeA" top={value} />}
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
