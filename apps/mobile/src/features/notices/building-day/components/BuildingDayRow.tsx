import { View } from 'react-native';
import { MapPinIcon } from 'phosphor-react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { ListRow, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { StatusBadge } from '../../components/NoticeScheduleRow';
import type { BuildingDayNoticeRowView } from '../useBuildingDayNotices';

/** WHY: the smallest icon ICON-02 allows, filled as ICON-03 asks at that size. */
const PIN = 12;

interface BuildingDayRowProps {
  row: BuildingDayNoticeRowView;
  onOpen: (row: BuildingDayNoticeRowView) => void;
}

export function BuildingDayRow({ row, onOpen }: BuildingDayRowProps) {
  const styles = useStyles();
  const color = useSemanticColors();
  return (
    <ListRow
      verticalPadding="xsmall"
      leftAlignment="top"
      rightAlignment="top"
      accessibilityRole="button"
      onPress={() => onOpen(row)}
      contents={
        <View style={styles.texts}>
          <Txt
            typography="t5"
            fontWeight="bold"
            color={row.isMuted ? 'neutralSubtle' : 'neutral'}
            lineBreakStrategyIOS="hangul-word"
            style={row.isMuted ? styles.struck : undefined}
          >
            {row.title}
          </Txt>
          {row.whenText !== null ? (
            <Txt typography="t3" color="neutralSubtle">
              {row.whenText}
            </Txt>
          ) : null}
          {row.rooms !== null ? (
            <View style={styles.roomLine}>
              <MapPinIcon size={PIN} weight="fill" color={color.fg.neutralSubtle} />
              <Txt typography="t3" color="neutralSubtle" numberOfLines={1} style={styles.shrink}>
                {row.rooms}
              </Txt>
            </View>
          ) : null}
          {row.department !== null ? (
            <Txt typography="t3" color="neutralMuted" numberOfLines={1}>
              {row.department}
            </Txt>
          ) : null}
        </View>
      }
      right={<StatusBadge status={row.status} text={row.statusText} />}
    />
  );
}

const useStyles = createThemedStyles(() => ({
  texts: { gap: SdsSpacing.x0_5 },
  roomLine: { flexDirection: 'row', alignItems: 'center', gap: SdsSpacing.x1 },
  shrink: { flexShrink: 1 },
  struck: { textDecorationLine: 'line-through' },
}));
