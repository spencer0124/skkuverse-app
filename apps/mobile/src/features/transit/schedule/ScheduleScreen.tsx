import type { ReactElement, RefObject } from 'react';
import { Platform, ScrollView, View, type ViewProps } from 'react-native';
import { Stack } from 'expo-router';
import { InfoIcon } from 'phosphor-react-native';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import NativeSegmentedControl from '@react-native-segmented-control/segmented-control';
import { hexToColor, useT, SdsSpacing } from '@skkuverse/shared';
import { SegmentedControl, Tab, useSemanticColors, createThemedStyles } from '@skkuverse/sds';
import { HeaderIconButton } from '@/components/HeaderIconButton';
import { TossfaceRuns } from '@/components/TossfaceRuns';
import { AdaptiveBanner } from '@/features/ads/AdaptiveBanner';
import { AdUnitIds } from '@/platform/ads';
import { RefreshFab, REFRESH_FAB_CLEARANCE } from '../components/RefreshFab';
import { InfoBanner } from './InfoBanner';
import { AiNotice } from './AiNotice';
import { DayGrid } from './DayGrid';
import { SectionCard } from './SectionCard';
import { ScheduleList } from './ScheduleList';
import { NoticeBar } from './NoticeBar';
import { SuspendedCard } from './components/SuspendedCard';
import { NoDataCard } from './components/NoDataCard';
import { NoServiceCard } from './components/NoServiceCard';
import { ErrorCard } from './components/ErrorCard';
import { ScheduleSkeleton } from './ScheduleSkeleton';
import { ServiceChips } from './ServiceChips';
import { BoardingSection } from './BoardingSection';
import { entriesOf } from './day-view.rules';
import type { ScheduleTone } from './schedule.types';
import { useSchedule } from './useSchedule';
import { useScheduleLanding } from './components/useScheduleLanding';

const GLASS_AVAILABLE = isLiquidGlassAvailable();

export function ScheduleScreen({
  groupId,
  serviceParam,
  dateParam,
  source,
}: {
  groupId: string;
  serviceParam?: string;
  dateParam?: string;
  source?: string;
}) {
  const styles = useStyles();
  const color = useSemanticColors();
  const { t } = useT();
  const {
    config,
    configLoading,
    configFailed,
    configLoad,
    screenConfig,
    infoUrl,
    handleInfoPress,
    isChips,
    currentService,
    selectedServiceIndex,
    selectService,
    activeSection,
    setActiveSection,
    routeTappedFromBoardingRef,
    schedule,
    scheduleError,
    refetchSchedule,
    refresh,
    scheduleLoad,
    now,
    currentWeek,
    selectedDayInWeekIndex,
    setSelectedDayInWeekIndex,
    selectedDay,
    dayView,
    isToday,
    bannerNotice,
    nextBus,
    openStation,
  } = useSchedule(groupId, serviceParam, dateParam, source);

  const {
    sectioned,
    scrollRef,
    innerViewRef,
    nextRowRef,
    pinnedHeightRef,
    boardingYRef,
    onSectionScroll,
    jumpTo,
    cancelLanding,
    land,
  } = useScheduleLanding({
    activeSection,
    setActiveSection,
    routeTappedFromBoardingRef,
    currentService,
    schedule,
    selectedDay,
    isToday,
    nextBus,
  });

  const refreshFab =
    refresh && currentService && config ? (
      <RefreshFab
        color={hexToColor(config.card.themeColor, color.bg.dataBrand)}
        onPress={refresh}
        analytics={{ content_type: 'schedule_refresh', item_id: currentService.serviceId }}
      />
    ) : null;

  if (configLoading || !config) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: '' }} />
        {configFailed ? <ErrorCard onRetry={configLoad.onRetry} /> : <ScheduleSkeleton />}
      </View>
    );
  }

  const tone: ScheduleTone = sectioned ? 'neutral' : 'colored';

  const stackScreen = (
    <Stack.Screen
      options={{
        title: config.label,
        headerRight: infoUrl
          ? () => (
              <HeaderIconButton onPress={handleInfoPress}>
                <InfoIcon size={22} color={color.fg.neutral} />
              </HeaderIconButton>
            )
          : undefined,
      }}
    />
  );

  const selector =
    screenConfig && screenConfig.services.length > 1 ? (
      isChips ? (
        <ServiceChips
          services={screenConfig.services}
          selectedId={currentService?.serviceId}
          onSelectInTransition={selectService}
        />
      ) : Platform.OS === 'ios' && GLASS_AVAILABLE ? (
        <NativeSegmentedControl
          values={screenConfig.services.map((s) => s.label)}
          selectedIndex={selectedServiceIndex}
          onChange={(e) => {
            const id = screenConfig.services[e.nativeEvent.selectedSegmentIndex]?.serviceId;
            if (id) selectService(id);
          }}
          style={styles.nativeSegmented}
        />
      ) : (
        <SegmentedControl value={currentService?.serviceId ?? ''} onValueChange={selectService}>
          {screenConfig.services.map((service) => (
            <SegmentedControl.Item key={service.serviceId} value={service.serviceId} typography="t3">
              <TossfaceRuns text={service.label} />
            </SegmentedControl.Item>
          ))}
        </SegmentedControl>
      )
    ) : null;

  const dayGrid =
    schedule?.status === 'active' && currentWeek ? (
      <DayGrid
        days={currentWeek.days}
        selectedIndex={selectedDayInWeekIndex}
        onSelect={setSelectedDayInWeekIndex}
      />
    ) : null;

  const dayNotices =
    schedule?.status === 'active' && dayView.notices.length > 0 ? (
      <>
        {bannerNotice && (
          <View style={styles.bannerWrapper}>
            {bannerNotice.style === 'ai' ? (
              <AiNotice text={bannerNotice.text} link={bannerNotice.link} />
            ) : (
              <InfoBanner text={bannerNotice.text} tone={tone} link={bannerNotice.link} />
            )}
          </View>
        )}

        {dayView.notices.slice(1).map((notice, i) =>
          notice.style === 'ai' ? (
            <View key={i} style={styles.noticeWrapper}>
              <AiNotice text={notice.text} link={notice.link} />
            </View>
          ) : (
            <NoticeBar key={i} notice={notice} tone={tone} />
          ),
        )}

      </>
    ) : null;

  const dayEntries = entriesOf(dayView.body);

  const timetable =
    scheduleError && !schedule ? (
      <ErrorCard onRetry={scheduleLoad.onRetry} />
    ) : !schedule ? (
      <ScheduleSkeleton />
    ) : schedule.status === 'suspended' ? (
      <SuspendedCard resumeDate={schedule.resumeDate} message={schedule.message} />
    ) : schedule.status === 'noData' ? (
      <NoDataCard />
    ) : schedule.status === 'active' ? (
      dayView.body.kind === 'noService' ? (
        <NoServiceCard label={dayView.body.label} />
      ) : dayEntries && selectedDay ? (
        <ScheduleList
          entries={dayEntries}
          routeBadges={screenConfig?.routeBadges ?? []}
          isToday={isToday && dayView.body.kind === 'runs'}
          now={now}
          nextEntryIndex={nextBus?.index}
          showFooter={!sectioned}
          sequences={currentService?.stopSequences}
          attachmentSources={
            screenConfig && currentService
              ? { catalog: screenConfig.stops, serviceId: currentService.serviceId, date: selectedDay.date }
              : undefined
          }
          layout={sectioned ? 'sectioned' : 'v1'}
          onStationPress={openStation}
          nextRowRef={sectioned ? nextRowRef : undefined}
          onNextRowLayout={sectioned ? () => land('nextRow') : undefined}
        />
      ) : null
    ) : (
      <ErrorCard onRetry={() => refetchSchedule()} />
    );

  if (sectioned && currentService && screenConfig) {
    const sectionedChildren: { element: ReactElement; sticky: boolean }[] = [
      {
        sticky: true,
        element: (
          <View
            key="pinned"
            style={styles.pinned}
            onLayout={(e) => (pinnedHeightRef.current = e.nativeEvent.layout.height)}
          >
            {dayNotices}
            {dayGrid ? <View style={styles.sectionDayGrid}>{dayGrid}</View> : null}
          </View>
        ),
      },
      {
        sticky: false,
        element: (
          <SectionCard key="timetable" style={styles.section}>
            {timetable}
          </SectionCard>
        ),
      },
      { sticky: true, element: <StickyBoundary key="boundary" /> },
      {
        sticky: false,
        element: (
          <View
            key="boarding"
            style={styles.boardingWrapper}
            onLayout={(e) => {
              boardingYRef.current = e.nativeEvent.layout.y;
              land('layout');
            }}
          >
            <SectionCard style={[styles.section, styles.boardingSection]}>
              <BoardingSection
                service={currentService}
                stops={screenConfig.stops}
                routeBadges={screenConfig.routeBadges}
                entries={dayEntries}
                onStationPress={openStation}
              />
            </SectionCard>
          </View>
        ),
      },
    ];

    return (
      <View style={styles.container}>
        {stackScreen}
        <SectionCard style={styles.headerSection}>
          {selector}
          <Tab value={activeSection} onChange={jumpTo} size="small">
            <Tab.Item value="timetable">{t('schedule.section.timetable')}</Tab.Item>
            <Tab.Item value="boarding">{t('schedule.section.boarding')}</Tab.Item>
          </Tab>
        </SectionCard>

        <ScrollView
          ref={scrollRef}
          // The d.ts types this as a RefObject that is never null, which no useRef is.
          innerViewRef={innerViewRef as RefObject<View>}
          style={styles.scrollView}
          contentContainerStyle={[styles.sectionedContent, refreshFab && styles.fabClearance]}
          stickyHeaderIndices={sectionedChildren.flatMap(({ sticky }, index) => (sticky ? [index] : []))}
          onScroll={onSectionScroll}
          onScrollBeginDrag={cancelLanding}
          scrollEventThrottle={32}
        >
          {sectionedChildren.map(({ element }) => element)}
        </ScrollView>

        {refreshFab}

        <AdaptiveBanner unitId={AdUnitIds.busBanner} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {stackScreen}

      <SectionCard style={styles.headerSection}>
        {selector}
        {dayGrid}
      </SectionCard>

      {dayNotices ? <SectionCard style={styles.timetableSection}>{dayNotices}</SectionCard> : null}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, refreshFab && styles.fabClearance]}
        bounces={false}
      >
        <SectionCard style={styles.timetableSection}>{timetable}</SectionCard>
      </ScrollView>

      {refreshFab}

      <AdaptiveBanner unitId={AdUnitIds.busBanner} />
    </View>
  );
}





function StickyBoundary(props: ViewProps) {
  return <View {...props} />;
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.neutralMuted,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: SdsSpacing.x2,
    paddingBottom: SdsSpacing.x5,
  },
  fabClearance: {
    paddingBottom: REFRESH_FAB_CLEARANCE + SdsSpacing.x5,
  },
  sectionedContent: {
    paddingBottom: SdsSpacing.x5,
  },
  pinned: {
    backgroundColor: color.bg.layerDefault,
  },
  boardingWrapper: {
    marginTop: SdsSpacing.x2,
  },
  headerSection: {
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x1,
    paddingBottom: SdsSpacing.x1,
    gap: SdsSpacing.x1,
  },
  bannerWrapper: {
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x2,
  },
  noticeWrapper: {
    marginHorizontal: SdsSpacing.gutter,
    marginTop: SdsSpacing.x1_5,
  },
  timetableSection: {
  },
  nativeSegmented: {
    alignSelf: 'stretch',
  },
  section: {
    paddingBottom: SdsSpacing.x7,
  },
  boardingSection: {
    paddingTop: SdsSpacing.x6,
  },
  sectionDayGrid: {
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x2,
  },
}));
