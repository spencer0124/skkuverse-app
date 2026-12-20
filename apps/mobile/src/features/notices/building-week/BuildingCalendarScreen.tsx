import { SectionList, View } from 'react-native';
import { Stack } from 'expo-router';
import { SdsSpacing, useT } from '@skkuverse/shared';
import { Loader, ResultSection, Txt, createThemedStyles } from '@skkuverse/sds';
import { CalendarRow } from './components/CalendarRow';
import { useBuildingCalendar } from './useBuildingCalendar';

interface BuildingCalendarScreenProps {
  skkuId: number;
  /** WHY: the name the sheet's header shows, passed in, since a building with no item this week has no name in the week's data. */
  name: string;
}

export function BuildingCalendarScreen({ skkuId, name }: BuildingCalendarScreenProps) {
  const styles = useStyles();
  const { t, tpl } = useT();
  const { state, sections, emptyText, failedText, onOpenRow, onRetry } = useBuildingCalendar(skkuId);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: tpl('building.calendarTitle', name) }} />
      {state === 'loading' ? (
        <View style={styles.loading}>
          <Loader size="small" tone="neutral" />
        </View>
      ) : null}
      {state === 'failed' || state === 'empty' ? (
        <ResultSection
          size="medium"
          description={state === 'failed' ? failedText : emptyText}
          primaryActionProps={state === 'failed' && onRetry ? { children: t('common.retry'), onPress: onRetry } : undefined}
          style={styles.result}
        />
      ) : null}
      {state === 'listed' ? (
        <SectionList
          sections={sections}
          keyExtractor={(row) => row.key}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.content}
          renderSectionHeader={({ section }) => (
            <Txt typography="t5" fontWeight="bold" accessibilityRole="header" style={styles.day}>
              {section.title}
            </Txt>
          )}
          renderItem={({ item }) => <CalendarRow row={item} onOpen={onOpenRow} />}
        />
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.layerDefault,
  },
  content: {
    paddingBottom: SdsSpacing.x12,
  },
  day: {
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x5,
    paddingBottom: SdsSpacing.x1,
  },
  loading: {
    padding: SdsSpacing.x10,
    alignItems: 'center',
  },
  // WHY: the state starts where the first day would, not centred on the screen.
  result: {
    flexGrow: 0,
    paddingTop: SdsSpacing.x16,
  },
}));
