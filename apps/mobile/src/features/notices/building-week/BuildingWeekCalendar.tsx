import { View } from 'react-native';
import { SdsSpacing, useT } from '@skkuverse/shared';
import { TextButton, createThemedStyles } from '@skkuverse/sds';
import { CalendarRow } from './components/CalendarRow';
import type { BuildingWeekNoticeRowView } from './useBuildingWeekRows';

interface BuildingWeekCalendarProps {
  rows: BuildingWeekNoticeRowView[];
  onOpenRow: (row: BuildingWeekNoticeRowView) => void;
  /** WHY: the building's whole calendar, since the sheet lists only the next occurrence of each item. */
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

const useStyles = createThemedStyles(() => ({
  // WHY: TextButton sets alignSelf to flex-start, so it centers along the main axis of a row, not by alignItems.
  showAll: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: SdsSpacing.x3_5,
  },
}));
