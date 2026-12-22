import { View } from 'react-native';
import { Badge, ListRow, TextButton, Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { formatClock, formatDay } from '../taxi.rules';
import type { TaxiCommentRow as Row } from '../taxi.types';

interface Props {
  row: Row;
  onDelete: (commentId: string) => void;
  onReport: (commentId: string) => void;
}

export function TaxiCommentRow({ row, onDelete, onReport }: Props) {
  const styles = useStyles();
  if (row.kind === 'deleted') {
    return (
      <ListRow
        horizontalPadding={0}
        verticalPadding="small"
        style={styles.row}
        contents={<Txt typography="t6" color="neutralSubtle">삭제된 댓글입니다</Txt>}
      />
    );
  }
  return (
    <ListRow
      horizontalPadding={0}
      verticalPadding="small"
      style={styles.row}
      contents={
        <View style={styles.body}>
          <View style={styles.meta}>
            <Txt typography="t5" fontWeight="bold" color="neutral">
              {row.tag}
            </Txt>
            {row.isPostAuthor ? (
              <Badge size="xsmall" color="brandContrast" backgroundColor="brandWeak">
                작성자
              </Badge>
            ) : null}
            <Txt typography="t3" color="neutralSubtle">
              {`${formatDay(row.createdAt)} ${formatClock(row.createdAt)}`}
            </Txt>
          </View>
          <Txt typography="t6" color="neutral">
            {row.text}
          </Txt>
        </View>
      }
      right={
        row.isMine ? (
          <TextButton typography="t3" color="neutralSubtle" onPress={() => onDelete(row.id)}>
            삭제
          </TextButton>
        ) : (
          <TextButton typography="t3" color="neutralSubtle" onPress={() => onReport(row.id)}>
            신고
          </TextButton>
        )
      }
      rightAlignment="top"
    />
  );
}

const useStyles = createThemedStyles(() => ({
  row: {
    paddingHorizontal: SdsSpacing.gutter,
  },
  body: {
    gap: SdsSpacing.x1,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x1_5,
  },
}));
