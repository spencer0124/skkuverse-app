import { View } from 'react-native';
import { useT, SdsSpacing } from '@skkuverse/shared';
import { createThemedStyles } from '@skkuverse/sds';
import type { NoticeScheduleFold, NoticeScheduleItem } from '../notice-schedule.types';
import { NoticeScheduleExpanderRow, NoticeScheduleRow } from './NoticeScheduleRow';
import { useNoticeScheduleSection, type NoticeScheduleMapTarget } from './useNoticeScheduleSection';

interface Props {
  schedule: readonly NoticeScheduleItem[];
  now: Date;
  onMapPress: (target: NoticeScheduleMapTarget) => void;
  onFoldExpand: (fold: NoticeScheduleFold) => void;
  /** WHY: under the audience table the table's own bottom space is the gap, so the timeline adds none. */
  isJoinedAbove: boolean;
}

export function NoticeScheduleSection({ schedule, now, onMapPress, onFoldExpand, isJoinedAbove }: Props) {
  const styles = useStyles();
  const { t } = useT();
  const { lines, onToggle, onToggleFold } = useNoticeScheduleSection({ schedule, now, onFoldExpand });

  return (
    <View style={isJoinedAbove ? null : styles.wrap} accessibilityRole="list" accessibilityLabel={t('notices.schedule.title')}>
      {lines.map((line, index) =>
        line.kind === 'item' ? (
          <NoticeScheduleRow
            key={line.row.id}
            row={line.row}
            isFirst={index === 0}
            isLast={index === lines.length - 1}
            onToggle={onToggle}
            onMapPress={onMapPress}
          />
        ) : (
          <NoticeScheduleExpanderRow
            key={`fold-${line.expander.fold}`}
            expander={line.expander}
            isFirst={index === 0}
            isLast={index === lines.length - 1}
            onToggle={onToggleFold}
          />
        ),
      )}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  wrap: {
    paddingTop: SdsSpacing.x6,
  },
}));
