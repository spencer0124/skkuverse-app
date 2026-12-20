import { StyleSheet, View } from 'react-native';
import { CaretRightIcon } from 'phosphor-react-native';
import { SdsRadius, SdsSpacing, useT } from '@skkuverse/shared';
import { Pressable, TextButton, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { StatusBadge } from '../components/NoticeScheduleRow';
import { toCalendarMeta } from './building-week.rules';
import type { BuildingWeekNoticeRowView } from './useBuildingWeekRows';

const TILE_SIZE = 44;

interface BuildingWeekCalendarProps {
  rows: BuildingWeekNoticeRowView[];
  onOpenRow: (row: BuildingWeekNoticeRowView) => void;
  /** WHY: the full list of the campus's week, which shows only the nearest rows of each building. */
  onShowAll: () => void;
}

export function BuildingWeekCalendar({ rows, onOpenRow, onShowAll }: BuildingWeekCalendarProps) {
  const styles = useStyles();
  const { t } = useT();
  return (
    <View>
      {rows.map((row) => (
        <CalendarRow key={row.key} row={row} onOpen={onOpenRow} />
      ))}
      <View style={styles.showAll}>
        <TextButton variant="arrow" typography="t4" fontWeight="medium" color="neutralSubtle" onPress={onShowAll}>
          {t('building.calendarMore')}
        </TextButton>
      </View>
    </View>
  );
}

function CalendarRow({ row, onOpen }: { row: BuildingWeekNoticeRowView; onOpen: (row: BuildingWeekNoticeRowView) => void }) {
  const styles = useStyles();
  const color = useSemanticColors();
  const { tpl } = useT();
  const meta = toCalendarMeta([
    row.leadSub,
    row.rooms,
    row.moreSessions > 0 ? tpl('building.weekNotices.moreSessions', row.moreSessions) : null,
  ]);

  return (
    <Pressable bg="transparent" feedback="color" onPress={() => onOpen(row)} style={styles.row}>
      <View style={styles.tile}>
        <Txt typography="t1" fontWeight="bold" color={row.isMuted ? 'neutralSubtle' : 'critical'} numberOfLines={1}>
          {row.lead}
        </Txt>
        <Txt typography="t7" fontWeight="bold" color={row.isMuted ? 'neutralSubtle' : 'neutral'} numberOfLines={1}>
          {row.dayOfMonth}
        </Txt>
      </View>
      <View style={styles.texts}>
        <Txt
          typography="t5"
          fontWeight="medium"
          color={row.isMuted ? 'neutralSubtle' : 'neutral'}
          numberOfLines={1}
          style={row.isMuted ? styles.struck : undefined}
        >
          {row.title}
        </Txt>
        {meta !== null ? (
          <Txt typography="t3" color="neutralSubtle" numberOfLines={1}>
            {meta}
          </Txt>
        ) : null}
      </View>
      <StatusBadge status={row.status} text={row.statusText} />
      <CaretRightIcon size={18} color={color.fg.placeholder} />
    </Pressable>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x5,
    paddingVertical: SdsSpacing.x2_5,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: SdsRadius.r3,
    // WHY: a layer role paints nothing on glass, so the tile takes neutralSubtle and a hairline to stay a white square there.
    backgroundColor: color.bg.neutralSubtle,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.stroke.neutralMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: SdsSpacing.x0_5,
  },
  struck: { textDecorationLine: 'line-through' },
  showAll: {
    alignItems: 'flex-start',
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x2,
    paddingBottom: SdsSpacing.x3,
  },
}));
