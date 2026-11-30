import { View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { ListRow, Txt, createThemedStyles } from '@skkuverse/sds';
import { StatusBadge } from '../../components/NoticeScheduleRow';
import type { BuildingWeekNoticeRowView } from '../useBuildingWeekRows';

interface BuildingWeekRowProps {
  row: BuildingWeekNoticeRowView;
  onOpen: (row: BuildingWeekNoticeRowView) => void;
}

export function BuildingWeekRow({ row, onOpen }: BuildingWeekRowProps) {
  const styles = useStyles();
  return (
    <ListRow
      verticalPadding="xsmall"
      leftAlignment="top"
      withArrow
      accessibilityRole="button"
      onPress={() => onOpen(row)}
      left={
        <View style={styles.timeColumn}>
          <Txt
            typography="t5"
            fontWeight="bold"
            color={row.todayIn === 'lead' ? 'brand' : row.isMuted ? 'neutralSubtle' : 'neutral'}
            numberOfLines={1}
          >
            {row.lead}
          </Txt>
          {row.leadSub !== null ? (
            <Txt typography="t3" color={row.todayIn === 'sub' ? 'brand' : 'neutralMuted'} numberOfLines={1}>
              {row.leadSub}
            </Txt>
          ) : null}
        </View>
      }
      contents={
        <View style={styles.texts}>
          <Txt
            typography="t5"
            fontWeight="semiBold"
            color={row.isMuted ? 'neutralSubtle' : 'neutral'}
            numberOfLines={1}
            style={row.isMuted ? styles.struck : undefined}
          >
            {row.title}
          </Txt>
          {row.detail !== null ? (
            <Txt typography="t3" color="neutralSubtle" numberOfLines={1}>
              {row.detail}
            </Txt>
          ) : null}
        </View>
      }
      right={<StatusBadge status={row.status} text={row.statusText} />}
    />
  );
}

const useStyles = createThemedStyles(() => ({
  timeColumn: { width: SdsSpacing.x14 },
  texts: { gap: SdsSpacing.x0_5 },
  struck: { textDecorationLine: 'line-through' },
}));
